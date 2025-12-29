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

    // Verify user authentication
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    if (authError || !user) {
      console.error('Authentication failed:', authError);
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if user is admin
    const { data: userRole } = await supabaseClient
      .rpc('get_user_role', { user_uuid: user.id });

    if (userRole !== 'admin') {
      return new Response(
        JSON.stringify({ error: 'Admin access required' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { 
      amendmentId, 
      decision, 
      decisionType, // 'discount' | 'rework' | 'accept_as_is'
      discountAmount,
      daysToDeliver,
      daysToInspect,
      notes 
    } = await req.json();

    console.log('Resolving escalation:', { amendmentId, decision, decisionType });

    // Use service role for updates
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Fetch the amendment
    const { data: amendment, error: amendmentError } = await supabaseAdmin
      .from('amendments')
      .select('*, tasks(*)')
      .eq('id', amendmentId)
      .single();

    if (amendmentError || !amendment) {
      console.error('Amendment not found:', amendmentError);
      return new Response(
        JSON.stringify({ error: 'Amendment not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const task = amendment.tasks;
    const taskId = amendment.task_id;

    // Update the amendment with marketplace decision
    const { error: updateError } = await supabaseAdmin
      .from('amendments')
      .update({
        status: 'resolved',
        marketplace_decision: decision,
        marketplace_decided_at: new Date().toISOString(),
        marketplace_decided_by: user.id,
        // Update with actual resolution values
        proposed_refund: decisionType === 'discount' ? discountAmount : amendment.proposed_refund,
        proposed_days_to_deliver: decisionType === 'rework' ? daysToDeliver : amendment.proposed_days_to_deliver,
        proposed_days_to_inspect: daysToInspect || amendment.proposed_days_to_inspect,
      })
      .eq('id', amendmentId);

    if (updateError) {
      console.error('Failed to update amendment:', updateError);
      return new Response(
        JSON.stringify({ error: 'Failed to update amendment' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Determine next task status based on decision
    let newTaskStatus: string;
    if (decisionType === 'accept_as_is') {
      newTaskStatus = 'awaiting_review'; // Client should now approve
    } else if (decisionType === 'rework') {
      newTaskStatus = 'amendment_approved'; // Tasker needs to redo work
    } else {
      newTaskStatus = 'awaiting_review'; // With discount applied, client should approve
    }

    // Update task status
    const { error: taskUpdateError } = await supabaseAdmin
      .from('tasks')
      .update({ status: newTaskStatus })
      .eq('id', taskId);

    if (taskUpdateError) {
      console.error('Failed to update task status:', taskUpdateError);
    }

    // If discount, we may need to create a TradeSafe amendment
    // For now, we'll handle this in the frontend/separate flow
    // This is a simplification - in production you'd call TradeSafe API here

    // Get parties for notifications
    const { data: bid } = await supabaseAdmin
      .from('bids')
      .select('tasker_id')
      .eq('id', task.accepted_bid_id)
      .single();

    // Create notifications
    const notifications = [];

    const decisionMessage = decisionType === 'accept_as_is' 
      ? 'The work has been deemed acceptable. Please approve to complete the task.'
      : decisionType === 'rework'
      ? 'The tasker has been asked to rework the deliverables.'
      : `A discount of R${discountAmount?.toFixed(2) || '0.00'} has been applied.`;

    // Notify client
    notifications.push({
      user_id: task.client_id,
      type: 'task_status_changed',
      title: 'Escalation Resolved',
      message: `Decision for "${task.title}": ${decisionMessage}`,
      task_id: taskId,
      metadata: { resolved: true, decisionType },
    });

    // Notify tasker
    if (bid?.tasker_id) {
      notifications.push({
        user_id: bid.tasker_id,
        type: 'task_status_changed',
        title: 'Escalation Resolved',
        message: `Decision for "${task.title}": ${decisionMessage}`,
        task_id: taskId,
        metadata: { resolved: true, decisionType },
      });
    }

    // Insert notifications
    if (notifications.length > 0) {
      await supabaseAdmin.from('notifications').insert(notifications);
    }

    console.log('Escalation resolved successfully');

    return new Response(
      JSON.stringify({
        success: true,
        amendmentId,
        newTaskStatus,
        message: 'Escalation resolved',
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error resolving escalation:', error);
    const errorMessage = error instanceof Error ? error.message : 'Internal server error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
