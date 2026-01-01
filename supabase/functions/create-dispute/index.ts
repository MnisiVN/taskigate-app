import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.58.0';
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Input validation schema
const createDisputeSchema = z.object({
  taskId: z.string().uuid('Invalid task ID format'),
  reason: z.string()
    .min(10, 'Reason must be at least 10 characters')
    .max(2000, 'Reason must be less than 2000 characters'),
  evidenceUrls: z.array(z.string().url('Invalid URL format'))
    .max(20, 'Maximum 20 evidence URLs allowed')
    .optional()
    .default([]),
});

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    );

    const {
      data: { user },
      error: userError,
    } = await supabaseClient.auth.getUser();

    if (userError || !user) {
      console.error('Authentication error:', userError);
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Parse and validate input
    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return new Response(
        JSON.stringify({ error: 'Invalid JSON body' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const parseResult = createDisputeSchema.safeParse(rawBody);
    if (!parseResult.success) {
      const errorMessages = parseResult.error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ');
      console.error('Validation error:', errorMessages);
      return new Response(
        JSON.stringify({ error: `Validation failed: ${errorMessages}` }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { taskId, reason, evidenceUrls } = parseResult.data;

    console.log(`Creating dispute for task ${taskId} by user ${user.id}`);

    // Get task details
    const { data: task, error: taskError } = await supabaseClient
      .from('tasks')
      .select('*')
      .eq('id', taskId)
      .single();

    if (taskError || !task) {
      console.error('Error fetching task:', taskError);
      return new Response(
        JSON.stringify({ error: 'Task not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify user is the task owner
    if (task.client_id !== user.id) {
      return new Response(
        JSON.stringify({ error: 'Only the task owner can create disputes' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify task is in awaiting_review status
    if (task.status !== 'awaiting_review') {
      return new Response(
        JSON.stringify({ error: 'Task must be awaiting completion confirmation to dispute' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get escrow details
    const { data: escrow, error: escrowError } = await supabaseClient
      .from('escrows')
      .select('*')
      .eq('ref_type', 'task')
      .eq('ref_id', taskId)
      .single();

    if (escrowError || !escrow) {
      console.error('Error fetching escrow:', escrowError);
      return new Response(
        JSON.stringify({ error: 'Escrow not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get TradeSafe access token and allocation ID
    const accessToken = await getTradeSafeAccessToken();
    
    // Get allocation ID from transaction
    const allocationId = await getTransactionAllocationId(accessToken, escrow.provider_ref);
    if (!allocationId) {
      return new Response(
        JSON.stringify({ error: 'Failed to get allocation ID from transaction' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Call TradeSafe to dispute delivery
    const disputeResult = await disputeDelivery(accessToken, allocationId);

    if (!disputeResult.success) {
      console.error('Failed to dispute delivery:', disputeResult.error);
      return new Response(
        JSON.stringify({ error: 'Failed to dispute delivery with TradeSafe' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`TradeSafe delivery disputed for allocation ${allocationId}`);


    // Create dispute record
    const { data: dispute, error: disputeError } = await supabaseClient
      .from('disputes')
      .insert({
        context_type: 'task',
        context_id: taskId,
        opener_id: user.id,
        reason,
        evidence_urls: evidenceUrls,
        status: 'open',
      })
      .select()
      .single();

    if (disputeError) {
      console.error('Error creating dispute:', disputeError);
      throw disputeError;
    }

    // Update task status to disputed
    const { error: updateTaskError } = await supabaseClient
      .from('tasks')
      .update({ status: 'disputed' })
      .eq('id', taskId);

    if (updateTaskError) {
      console.error('Error updating task status:', updateTaskError);
      throw updateTaskError;
    }

    console.log(`Dispute created for task ${taskId}: ${dispute.id}`);

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Dispute created successfully',
        data: { disputeId: dispute.id, taskId },
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in create-dispute function:', error);
    const errorMessage = error instanceof Error ? error.message : 'Internal server error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

async function getTradeSafeAccessToken(): Promise<string> {
  const clientId = Deno.env.get('TRADESAFE_CLIENT_ID');
  const clientSecret = Deno.env.get('TRADESAFE_CLIENT_SECRET');
  const authEndpoint = 'https://auth.tradesafe.co.za/oauth/token';

  const response = await fetch(authEndpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      grant_type: 'client_credentials',
      client_id: clientId,
      client_secret: clientSecret,
    }),
  });

  if (!response.ok) {
    throw new Error(`Failed to get TradeSafe access token: ${response.statusText}`);
  }

  const data = await response.json();
  return data.access_token;
}

async function getTransactionAllocationId(accessToken: string, transactionId: string): Promise<string | null> {
  try {
    const isProduction = (Deno.env.get('TRADESAFE_ENVIRONMENT') || 'production') === 'production';
    const graphqlEndpoint = isProduction 
      ? 'https://api.tradesafe.co.za/graphql' 
      : 'https://api.sandbox.tradesafe.co.za/graphql';

    const graphqlQuery = {
      query: `
        query getTransaction($id: ID!) {
          transaction(id: $id) {
            id
            allocations {
              id
            }
          }
        }
      `,
      variables: {
        id: transactionId
      }
    };

    const response = await fetch(graphqlEndpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(graphqlQuery)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('TradeSafe get transaction error:', errorText);
      return null;
    }

    const result = await response.json();
    
    if (result.errors) {
      console.error('GraphQL errors:', result.errors);
      return null;
    }

    const allocations = result.data?.transaction?.allocations;
    if (!allocations || allocations.length === 0) {
      console.error('No allocations found for transaction');
      return null;
    }

    // Return the first allocation ID
    return allocations[0].id;
  } catch (error) {
    console.error('Error getting allocation ID:', error);
    return null;
  }
}

async function disputeDelivery(accessToken: string, allocationId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const isProduction = (Deno.env.get('TRADESAFE_ENVIRONMENT') || 'production') === 'production';
    const graphqlEndpoint = isProduction 
      ? 'https://api.tradesafe.co.za/graphql' 
      : 'https://api.sandbox.tradesafe.co.za/graphql';

    const graphqlQuery = {
      query: `
        mutation allocationDisputeDelivery($id: ID!) {
          allocationDisputeDelivery(id: $id) {
            id
            state
          }
        }
      `,
      variables: {
        id: allocationId
      }
    };

    const response = await fetch(graphqlEndpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(graphqlQuery)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('TradeSafe dispute delivery error:', errorText);
      return { success: false, error: errorText };
    }

    const result = await response.json();
    
    if (result.errors) {
      console.error('GraphQL errors:', result.errors);
      return { success: false, error: JSON.stringify(result.errors) };
    }

    console.log('Allocation dispute delivery result:', result.data);
    return { success: true };
  } catch (error) {
    console.error('Error disputing delivery:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
}
