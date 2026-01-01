import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.58.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const JOB_NAME = 'auto-dispute-amendments';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseClient = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
  );

  // Create job run record
  const { data: jobRun, error: jobRunError } = await supabaseClient
    .from('job_runs')
    .insert({
      job_name: JOB_NAME,
      status: 'running',
      started_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (jobRunError) {
    console.error('Failed to create job run record:', jobRunError);
  }

  const jobRunId = jobRun?.id;

  try {
    console.log('🕐 Checking for expired amendments...');

    // Find amendments that are pending and past their deadline (48 hours from creation)
    const fortyEightHoursAgo = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();

    const { data: expiredAmendments, error: fetchError } = await supabaseClient
      .from('amendments')
      .select('*, tasks!inner(*)')
      .eq('status', 'pending')
      .lt('created_at', fortyEightHoursAgo);

    if (fetchError) {
      console.error('Error fetching expired amendments:', fetchError);
      throw fetchError;
    }

    console.log(`📋 Found ${expiredAmendments?.length || 0} expired amendments`);

    if (!expiredAmendments || expiredAmendments.length === 0) {
      // Update job run as completed with no items
      if (jobRunId) {
        await supabaseClient
          .from('job_runs')
          .update({
            status: 'completed',
            completed_at: new Date().toISOString(),
            items_processed: 0,
            errors_count: 0,
            result_summary: { message: 'No expired amendments found' },
          })
          .eq('id', jobRunId);
      }

      return new Response(
        JSON.stringify({ message: 'No expired amendments found' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const results = [];

    for (const amendment of expiredAmendments) {
      try {
        console.log(`⏳ Auto-disputing amendment ${amendment.id} for task "${amendment.tasks.title}"`);

        const task = amendment.tasks;

        // Fetch escrow details
        const { data: escrow, error: escrowError } = await supabaseClient
          .from('escrows')
          .select('*')
          .eq('ref_id', task.id)
          .eq('ref_type', 'task')
          .single();

        if (escrowError || !escrow || !escrow.provider_ref) {
          console.error(`❌ Escrow not found for task ${task.id}`);
          results.push({ amendmentId: amendment.id, success: false, error: 'Escrow not found' });
          continue;
        }

        // Get TradeSafe access token
        const accessToken = await getTradeSafeAccessToken();
        
        // Get transaction allocation ID
        const allocationId = await getTransactionAllocationId(accessToken, escrow.provider_ref);
        
        // Dispute delivery on TradeSafe
        const disputeResult = await disputeDelivery(accessToken, allocationId);
        
        if (!disputeResult.success) {
          console.error(`❌ Failed to dispute on TradeSafe for amendment ${amendment.id}`);
          results.push({ amendmentId: amendment.id, success: false, error: disputeResult.error });
          continue;
        }

        // Update amendment status
        await supabaseClient
          .from('amendments')
          .update({
            status: 'expired',
            responded_at: new Date().toISOString(),
          })
          .eq('id', amendment.id);

        // Create dispute record
        const { data: dispute, error: disputeError } = await supabaseClient
          .from('disputes')
          .insert({
            context_type: 'task',
            context_id: task.id,
            opener_id: task.client_id,
            reason: `Amendment expired - tasker did not respond within 48 hours`,
            status: 'open',
          })
          .select()
          .single();

        if (disputeError) {
          console.error(`❌ Failed to create dispute record for amendment ${amendment.id}:`, disputeError);
          results.push({ amendmentId: amendment.id, success: false, error: 'Failed to create dispute' });
          continue;
        }

        // Update task status to disputed
        await supabaseClient
          .from('tasks')
          .update({ status: 'disputed' })
          .eq('id', task.id);

        console.log(`✅ Auto-disputed amendment ${amendment.id}, created dispute ${dispute.id}`);
        results.push({ amendmentId: amendment.id, success: true, disputeId: dispute.id });

      } catch (error) {
        console.error(`❌ Error processing amendment ${amendment.id}:`, error);
        results.push({ 
          amendmentId: amendment.id, 
          success: false, 
          error: error instanceof Error ? error.message : 'Unknown error' 
        });
      }
    }

    const successCount = results.filter(r => r.success).length;
    const errorCount = results.filter(r => !r.success).length;
    console.log(`✅ Auto-disputed ${successCount}/${expiredAmendments.length} amendments`);

    // Update job run as completed
    if (jobRunId) {
      await supabaseClient
        .from('job_runs')
        .update({
          status: errorCount > 0 ? 'completed_with_errors' : 'completed',
          completed_at: new Date().toISOString(),
          items_processed: successCount,
          errors_count: errorCount,
          result_summary: { 
            processed: expiredAmendments.length,
            successful: successCount,
            errors: errorCount,
            results 
          },
        })
        .eq('id', jobRunId);
    }

    return new Response(
      JSON.stringify({ 
        message: `Processed ${expiredAmendments.length} expired amendments`,
        results 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in auto-dispute-amendments:', error);
    const errorMessage = error instanceof Error ? error.message : 'Internal server error';
    
    // Update job run as failed
    if (jobRunId) {
      await supabaseClient
        .from('job_runs')
        .update({
          status: 'failed',
          completed_at: new Date().toISOString(),
          error_details: errorMessage,
        })
        .eq('id', jobRunId);
    }

    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

async function getTradeSafeAccessToken(): Promise<string> {
  const clientId = Deno.env.get('TRADESAFE_CLIENT_ID');
  const clientSecret = Deno.env.get('TRADESAFE_CLIENT_SECRET');
  
  if (!clientId || !clientSecret) {
    throw new Error('TradeSafe credentials not configured');
  }

  const tokenUrl = 'https://auth.tradesafe.co.za/oauth/token';
  const body = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: clientId,
    client_secret: clientSecret,
    scope: '*',
  });

  let lastErr: unknown;
  for (const delay of [0, 300, 1000]) {
    try {
      if (delay) await new Promise((r) => setTimeout(r, delay));
      const res = await fetch(tokenUrl, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/x-www-form-urlencoded', 
          'Accept': 'application/json' 
        },
        body: body.toString(),
      });
      const text = await res.text();
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (!ct.includes('application/json')) {
        throw new Error(`OAuth expected JSON but got ${ct || 'unknown'} (HTTP ${res.status}). Body: ${text.slice(0, 200)}`);
      }
      const json = JSON.parse(text);
      if (!res.ok || !json?.access_token) {
        throw new Error(`OAuth error (HTTP ${res.status}): ${text}`);
      }
      return json.access_token;
    } catch (e) {
      lastErr = e;
    }
  }
  throw new Error(`TradeSafe OAuth failed: ${String(lastErr)}`);
}

async function getTransactionAllocationId(accessToken: string, transactionId: string): Promise<string> {
  const isProduction = (Deno.env.get('TRADESAFE_ENVIRONMENT') || 'production') === 'production';
  const graphqlUrl = isProduction
    ? 'https://api.tradesafe.co.za/graphql'
    : 'https://api-developer.tradesafe.dev/graphql';

  const query = `
    query GetTransaction($id: ID!) {
      transaction(id: $id) {
        id
        allocations {
          id
        }
      }
    }
  `;

  const response = await fetch(graphqlUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      query,
      variables: { id: transactionId },
    }),
  });

  if (!response.ok) {
    throw new Error('Failed to fetch transaction details');
  }

  const data = await response.json();
  
  if (data.errors) {
    console.error('GraphQL errors:', data.errors);
    throw new Error('Failed to fetch transaction allocation');
  }

  const allocations = data.data?.transaction?.allocations;
  if (!allocations || allocations.length === 0) {
    throw new Error('No allocations found for transaction');
  }

  return allocations[0].id;
}

async function disputeDelivery(
  accessToken: string, 
  allocationId: string,
  reason: string = 'Amendment expired - tasker did not respond within 48 hours'
): Promise<{ success: boolean; error?: string }> {
  const isProduction = (Deno.env.get('TRADESAFE_ENVIRONMENT') || 'production') === 'production';
  const graphqlUrl = isProduction
    ? 'https://api.tradesafe.co.za/graphql'
    : 'https://api-developer.tradesafe.dev/graphql';

  const mutation = `
    mutation ($id: ID!, $comment: String!) {
      allocationDisputeDelivery(id: $id, comment: $comment) {
        id
        state
      }
    }
  `;

  console.log('Disputing delivery for allocation:', allocationId);

  const response = await fetch(graphqlUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      query: mutation,
      variables: { id: allocationId, comment: reason },
    }),
  });

  if (!response.ok) {
    return { success: false, error: 'Failed to dispute delivery on TradeSafe' };
  }

  const data = await response.json();
  
  if (data.errors) {
    const msg = String(data.errors?.[0]?.message ?? 'Unknown error');
    // TradeSafe returns this when a dispute already exists; treat as idempotent success
    if (msg.toLowerCase().includes('already') && msg.toLowerCase().includes('disput')) {
      console.log(`ℹ️ TradeSafe allocation already disputed; continuing. msg=${msg}`);
      return { success: true };
    }

    console.error('GraphQL errors:', data.errors);
    return { success: false, error: msg };
  }

  const result = data.data?.allocationDisputeDelivery;
  return { success: !!result?.id };
}
