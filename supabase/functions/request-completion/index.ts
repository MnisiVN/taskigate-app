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

    // Service client to perform privileged updates after auth checks
    const serviceClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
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

    const { taskId, evidence } = await req.json();

    if (!taskId) {
      return new Response(
        JSON.stringify({ error: 'Task ID is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Processing completion request for task ${taskId} by user ${user.id}`);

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

    // Get accepted bid details
    const { data: acceptedBid, error: bidError } = await supabaseClient
      .from('bids')
      .select('*')
      .eq('id', task.accepted_bid_id)
      .single();

    if (bidError || !acceptedBid) {
      console.error('Error fetching accepted bid:', bidError);
      return new Response(
        JSON.stringify({ error: 'Accepted bid not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify user is the assigned tasker
    if (acceptedBid.tasker_id !== user.id) {
      return new Response(
        JSON.stringify({ error: 'Only the assigned tasker can request completion' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify task is in progress or amendment approved
    if (task.status !== 'in_progress' && task.status !== 'amendment_approved') {
      return new Response(
        JSON.stringify({ error: 'Task must be in progress or amendment approved to request completion' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Update task status to awaiting_review with completion evidence
    const reviewDeadline = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
    
    const { error: updateError } = await serviceClient
      .from('tasks')
      .update({ 
        status: 'awaiting_review',
        completion_evidence: evidence || [],
        completion_requested_at: new Date().toISOString(),
        review_deadline: reviewDeadline.toISOString(),
        updated_at: new Date().toISOString() 
      })
      .eq('id', taskId);

    if (updateError) {
      console.error('Error updating task status:', updateError);
      throw updateError;
    }

    console.log(`Task ${taskId} status updated to awaiting_review (awaiting client review)`);

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Completion requested. Awaiting client review.',
        data: { taskId },
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in request-completion function:', error);
    const errorMessage = error instanceof Error ? error.message : 'Internal server error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
