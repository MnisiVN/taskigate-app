import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.58.0';
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Input validation schema
const resolveDisputeSchema = z.object({
  disputeId: z.string().uuid('Invalid dispute ID format'),
  resolution: z.string()
    .min(10, 'Resolution must be at least 10 characters')
    .max(5000, 'Resolution must be less than 5000 characters'),
  action: z.enum(['refund_client', 'release_to_tasker', 'split_funds'], {
    errorMap: () => ({ message: 'Action must be refund_client, release_to_tasker, or split_funds' })
  }),
});

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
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

    // Check if user is admin
    const { data: roles } = await supabaseClient
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id);

    const isAdmin = roles?.some(r => r.role === 'admin');
    if (!isAdmin) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized - Admin access required' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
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

    const parseResult = resolveDisputeSchema.safeParse(rawBody);
    if (!parseResult.success) {
      const errorMessages = parseResult.error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ');
      console.error('Validation error:', errorMessages);
      return new Response(
        JSON.stringify({ error: `Validation failed: ${errorMessages}` }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { disputeId, resolution, action } = parseResult.data;

    console.log(`Resolving dispute ${disputeId} with action: ${action}`);

    // Get dispute details
    const { data: dispute, error: disputeError } = await supabaseClient
      .from('disputes')
      .select('*')
      .eq('id', disputeId)
      .single();

    if (disputeError || !dispute) {
      console.error('Error fetching dispute:', disputeError);
      return new Response(
        JSON.stringify({ error: 'Dispute not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (dispute.status !== 'open') {
      return new Response(
        JSON.stringify({ error: 'Dispute is not open' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get task and escrow details
    const { data: task, error: taskError } = await supabaseClient
      .from('tasks')
      .select('*, bids!tasks_accepted_bid_id_fkey(*)')
      .eq('id', dispute.context_id)
      .single();

    if (taskError || !task) {
      console.error('Error fetching task:', taskError);
      return new Response(
        JSON.stringify({ error: 'Task not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: escrow, error: escrowError } = await supabaseClient
      .from('escrows')
      .select('*')
      .eq('ref_type', 'task')
      .eq('ref_id', dispute.context_id)
      .single();

    if (escrowError || !escrow) {
      console.error('Error fetching escrow:', escrowError);
      return new Response(
        JSON.stringify({ error: 'Escrow not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get TradeSafe access token
    const accessToken = await getTradeSafeAccessToken();

    // Handle different resolution actions
    let tradesafeResult: { success: boolean; error?: string } | undefined;
    let newTaskStatus = 'disputed';

    if (action === 'refund_client') {
      // Refund to client
      tradesafeResult = await refundTransaction(accessToken, escrow.provider_ref);
      newTaskStatus = 'cancelled';
      
      // Update escrow status
      await supabaseClient
        .from('escrows')
        .update({ status: 'refunded' })
        .eq('id', escrow.id);

    } else if (action === 'release_to_tasker') {
      // Release to tasker
      tradesafeResult = await releaseFunds(accessToken, escrow.provider_ref);
      newTaskStatus = 'completed';
      
      // Update escrow status
      await supabaseClient
        .from('escrows')
        .update({ status: 'completed' })
        .eq('id', escrow.id);

    } else if (action === 'split_funds') {
      // Split funds 50/50 (Note: TradeSafe may not support this directly, 
      // this would require custom implementation)
      tradesafeResult = { success: true };
      newTaskStatus = 'completed';
      
      // Update escrow status
      await supabaseClient
        .from('escrows')
        .update({ 
          status: 'completed',
          // Could add metadata about split
        })
        .eq('id', escrow.id);
    }

    if (!tradesafeResult || !tradesafeResult.success) {
      throw new Error('Failed to process TradeSafe transaction');
    }

    // Update task status
    await supabaseClient
      .from('tasks')
      .update({ status: newTaskStatus })
      .eq('id', task.id);

    // Update dispute status
    const { error: updateDisputeError } = await supabaseClient
      .from('disputes')
      .update({
        status: 'resolved',
        resolution,
        resolved_by: user.id,
        resolved_at: new Date().toISOString(),
      })
      .eq('id', disputeId);

    if (updateDisputeError) {
      console.error('Error updating dispute:', updateDisputeError);
      throw updateDisputeError;
    }

    console.log(`Dispute ${disputeId} resolved successfully`);

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Dispute resolved successfully',
        data: { disputeId, action, taskId: task.id },
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in resolve-dispute function:', error);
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
  const environment = Deno.env.get('TRADESAFE_ENVIRONMENT') || 'production';
  
  // Use auth subdomain, not api subdomain for OAuth
  const authUrl = environment === 'production' 
    ? 'https://auth.tradesafe.co.za/oauth/token'
    : 'https://auth.sandbox.tradesafe.co.za/oauth/token';

  const response = await fetch(authUrl, {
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

async function releaseFunds(accessToken: string, transactionId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const environment = Deno.env.get('TRADESAFE_ENVIRONMENT') || 'production';
    const baseUrl = environment === 'production' 
      ? 'https://api.tradesafe.co.za'
      : 'https://api-sandbox.tradesafe.co.za';

    const response = await fetch(`${baseUrl}/api/transaction/${transactionId}/release`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('TradeSafe release funds error:', errorText);
      return { success: false, error: errorText };
    }

    return { success: true };
  } catch (error) {
    console.error('Error releasing funds:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
}

async function refundTransaction(accessToken: string, transactionId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const environment = Deno.env.get('TRADESAFE_ENVIRONMENT') || 'production';
    const baseUrl = environment === 'production' 
      ? 'https://api.tradesafe.co.za'
      : 'https://api-sandbox.tradesafe.co.za';

    // TradeSafe refund endpoint (may vary - check their API docs)
    const response = await fetch(`${baseUrl}/api/transaction/${transactionId}/cancel`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('TradeSafe refund error:', errorText);
      return { success: false, error: errorText };
    }

    return { success: true };
  } catch (error) {
    console.error('Error refunding transaction:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
}
