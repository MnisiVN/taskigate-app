import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.58.0';
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Input validation schema
const completeTaskSchema = z.object({
  taskId: z.string().uuid('Invalid task ID format'),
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

    const parseResult = completeTaskSchema.safeParse(rawBody);
    if (!parseResult.success) {
      const errorMessages = parseResult.error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ');
      console.error('Validation error:', errorMessages);
      return new Response(
        JSON.stringify({ error: `Validation failed: ${errorMessages}` }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { taskId } = parseResult.data;

    console.log(`Processing task completion for task ${taskId} by user ${user.id}`);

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
        JSON.stringify({ error: 'Only the task owner can complete tasks' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify task is in awaiting_review status
    if (task.status !== 'awaiting_review') {
      return new Response(
        JSON.stringify({ error: 'Task must be awaiting completion confirmation' }),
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

    // Get TradeSafe access token and allocation info
    const accessToken = await getTradeSafeAccessToken();
    
    // Get allocation ID and state from transaction
    const allocationInfo = await getTransactionAllocationInfo(accessToken, escrow.provider_ref);
    if (!allocationInfo) {
      return new Response(
        JSON.stringify({ error: 'Failed to get allocation info from transaction' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Allocation state: ${allocationInfo.state}, ID: ${allocationInfo.id}`);

    // If allocation hasn't started delivery yet, start it first
    if (allocationInfo.state !== 'DELIVERY_STARTED' && allocationInfo.state !== 'DELIVERED') {
      console.log(`Starting delivery first (current state: ${allocationInfo.state})`);
      const startResult = await startDelivery(accessToken, allocationInfo.id);
      if (!startResult.success) {
        console.error('Failed to start delivery:', startResult.error);
        // Don't fail - try to accept anyway in case the state just wasn't updated
      } else {
        console.log('Delivery started successfully');
      }
    }

    // Release funds via TradeSafe
    const releaseResult = await releaseFunds(accessToken, allocationInfo.id);

    if (!releaseResult.success) {
      console.error('Failed to release funds:', releaseResult.error);
      return new Response(
        JSON.stringify({ error: 'Failed to release funds' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Funds release initiated for escrow ${escrow.provider_ref}`);
    console.log(`TradeSafe webhook will update task and escrow status to completed when funds are released`);

    // Trigger referral reward check for the task client
    try {
      const serviceClient = createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
      );
      
      await serviceClient.functions.invoke('process-referral-reward', {
        body: { userId: task.client_id }
      });
      console.log('Referral reward check triggered for user:', task.client_id);
    } catch (referralError) {
      // Don't fail the task completion if referral reward fails
      console.error('Referral reward check failed (non-blocking):', referralError);
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Funds release initiated successfully',
        data: { taskId, escrowId: escrow.provider_ref },
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in complete-task function:', error);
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

async function getTransactionAllocationInfo(accessToken: string, transactionId: string): Promise<{ id: string; state: string } | null> {
  try {
    const isProduction = (Deno.env.get('TRADESAFE_ENVIRONMENT') || 'production') === 'production';
    const graphqlEndpoint = isProduction 
      ? 'https://api.tradesafe.co.za/graphql' 
      : 'https://api-developer.tradesafe.dev/graphql';

    const graphqlQuery = {
      query: `
        query getTransaction($id: ID!) {
          transaction(id: $id) {
            id
            allocations {
              id
              state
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

    // Return the first allocation ID and state
    return { id: allocations[0].id, state: allocations[0].state };
  } catch (error) {
    console.error('Error getting allocation info:', error);
    return null;
  }
}

async function startDelivery(accessToken: string, allocationId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const isProduction = (Deno.env.get('TRADESAFE_ENVIRONMENT') || 'production') === 'production';
    const graphqlEndpoint = isProduction 
      ? 'https://api.tradesafe.co.za/graphql' 
      : 'https://api-developer.tradesafe.dev/graphql';

    const graphqlQuery = {
      query: `
        mutation allocationStartDelivery($id: ID!) {
          allocationStartDelivery(id: $id) {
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
      console.error('TradeSafe start delivery error:', errorText);
      return { success: false, error: errorText };
    }

    const result = await response.json();
    
    if (result.errors) {
      console.error('GraphQL errors:', result.errors);
      return { success: false, error: JSON.stringify(result.errors) };
    }

    console.log('Start delivery result:', result.data);
    return { success: true };
  } catch (error) {
    console.error('Error starting delivery:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
}

async function releaseFunds(accessToken: string, allocationId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const isProduction = (Deno.env.get('TRADESAFE_ENVIRONMENT') || 'production') === 'production';
    const graphqlEndpoint = isProduction 
      ? 'https://api.tradesafe.co.za/graphql' 
      : 'https://api-developer.tradesafe.dev/graphql';

    const graphqlQuery = {
      query: `
        mutation allocationAcceptDelivery($id: ID!) {
          allocationAcceptDelivery(id: $id) {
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
      console.error('TradeSafe accept delivery error:', errorText);
      return { success: false, error: errorText };
    }

    const result = await response.json();
    
    if (result.errors) {
      console.error('GraphQL errors:', result.errors);
      return { success: false, error: JSON.stringify(result.errors) };
    }

    console.log('Allocation accept delivery result:', result.data);
    return { success: true };
  } catch (error) {
    console.error('Error accepting delivery:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
}
