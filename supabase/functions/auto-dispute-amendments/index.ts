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
  const environment = Deno.env.get('TRADESAFE_ENVIRONMENT') || 'production';

  const authUrl = environment === 'sandbox'
    ? 'https://sandbox-auth.tradesafe.co.za/oauth2/token'
    : 'https://auth.tradesafe.co.za/oauth2/token';

  const response = await fetch(authUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: clientId!,
      client_secret: clientSecret!,
    }),
  });

  if (!response.ok) {
    throw new Error('Failed to get TradeSafe access token');
  }

  const data = await response.json();
  return data.access_token;
}

async function getTransactionAllocationId(accessToken: string, transactionId: string): Promise<string> {
  const environment = Deno.env.get('TRADESAFE_ENVIRONMENT') || 'production';
  const graphqlUrl = environment === 'sandbox'
    ? 'https://sandbox-api-gateway.tradesafe.co.za/graphql'
    : 'https://api-gateway.tradesafe.co.za/graphql';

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
  allocationId: string
): Promise<{ success: boolean; error?: string }> {
  const environment = Deno.env.get('TRADESAFE_ENVIRONMENT') || 'production';
  const graphqlUrl = environment === 'sandbox'
    ? 'https://sandbox-api-gateway.tradesafe.co.za/graphql'
    : 'https://api-gateway.tradesafe.co.za/graphql';

  const mutation = `
    mutation DeliveryDispute($allocationId: ID!) {
      deliveryDispute(allocationId: $allocationId) {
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
      variables: { allocationId },
    }),
  });

  if (!response.ok) {
    return { success: false, error: 'Failed to dispute delivery on TradeSafe' };
  }

  const data = await response.json();
  
  if (data.errors) {
    console.error('GraphQL errors:', data.errors);
    return { success: false, error: data.errors[0]?.message || 'Unknown error' };
  }

  const result = data.data?.deliveryDispute;
  return { success: !!result?.id };
}
