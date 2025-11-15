import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.58.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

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

    const { data: { user }, error: userError } = await supabaseClient.auth.getUser();
    if (userError || !user) {
      console.error('Authentication error:', userError);
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { taskId } = await req.json();
    console.log('Getting payment link for task:', taskId);

    // Verify user owns this task
    const { data: task, error: taskError } = await supabaseClient
      .from('tasks')
      .select('client_id, status, accepted_bid_id')
      .eq('id', taskId)
      .single();

    if (taskError || !task) {
      console.error('Task fetch error:', taskError);
      return new Response(
        JSON.stringify({ error: 'Task not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (task.client_id !== user.id) {
      console.error('User does not own this task');
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get the escrow for this task
    const { data: escrow, error: escrowError } = await supabaseClient
      .from('escrows')
      .select('*')
      .eq('ref_id', taskId)
      .eq('ref_type', 'task')
      .single();

    if (escrowError || !escrow) {
      console.error('Escrow not found:', escrowError);
      return new Response(
        JSON.stringify({ error: 'No payment pending for this task' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Only allow payment link for pending deposits
    if (escrow.status !== 'pending_deposit') {
      console.log('Escrow status is not pending_deposit:', escrow.status);
      return new Response(
        JSON.stringify({ error: 'Payment already processed or escrow not active' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!escrow.provider_ref) {
      console.error('No TradeSafe transaction reference found');
      return new Response(
        JSON.stringify({ error: 'No transaction reference found' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Call tradesafe-query function with GraphQL query
    const { data: queryResult, error: queryError } = await supabaseClient.functions.invoke('tradesafe-query', {
      body: {
        query: `
          query GetTransaction($id: ID!) {
            transaction(id: $id) {
              id
              depositLink {
                url
              }
            }
          }
        `,
        variables: { id: escrow.provider_ref }
      }
    });

    if (queryError) {
      console.error('TradeSafe query error:', queryError);
      return new Response(
        JSON.stringify({ error: queryError.message || 'Failed to get payment URL' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const paymentUrl = queryResult?.transaction?.depositLink?.url;
    
    if (!paymentUrl) {
      return new Response(
        JSON.stringify({ error: 'Payment URL not available' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Successfully retrieved payment URL');

    return new Response(
      JSON.stringify({ paymentUrl }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in get-payment-link:', error);
    const errorMessage = error instanceof Error ? error.message : 'Internal server error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
