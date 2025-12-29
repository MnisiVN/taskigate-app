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

    const { taskId, amendmentId, reason } = await req.json();

    console.log('Escalating issue for task:', taskId, 'amendment:', amendmentId);

    // Use service role for updates
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Fetch task details
    const { data: task, error: taskError } = await supabaseClient
      .from('tasks')
      .select('*')
      .eq('id', taskId)
      .single();

    if (taskError || !task) {
      console.error('Task not found:', taskError);
      return new Response(
        JSON.stringify({ error: 'Task not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify user is task owner
    if (task.client_id !== user.id) {
      console.error('User is not task owner');
      return new Response(
        JSON.stringify({ error: 'Not authorized to escalate this task' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Fetch the amendment if provided, or get the latest one
    let amendment;
    if (amendmentId) {
      const { data, error } = await supabaseClient
        .from('amendments')
        .select('*')
        .eq('id', amendmentId)
        .single();
      
      if (error) {
        console.error('Amendment not found:', error);
        return new Response(
          JSON.stringify({ error: 'Amendment not found' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      amendment = data;
    } else {
      // Get latest amendment for this task
      const { data, error } = await supabaseClient
        .from('amendments')
        .select('*')
        .eq('task_id', taskId)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();
      
      if (error || !data) {
        console.error('No amendment found for task');
        return new Response(
          JSON.stringify({ error: 'No amendment found to escalate' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      amendment = data;
    }

    // Update the amendment with escalation info
    const { error: updateAmendmentError } = await supabaseAdmin
      .from('amendments')
      .update({
        status: 'escalated',
        escalated_at: new Date().toISOString(),
        escalated_reason: reason || null,
      })
      .eq('id', amendment.id);

    if (updateAmendmentError) {
      console.error('Failed to update amendment:', updateAmendmentError);
      return new Response(
        JSON.stringify({ error: 'Failed to escalate amendment' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Update task status to escalated
    const { error: taskUpdateError } = await supabaseAdmin
      .from('tasks')
      .update({ status: 'escalated' })
      .eq('id', taskId);

    if (taskUpdateError) {
      console.error('Failed to update task status:', taskUpdateError);
    }

    // Get tasker info for notification
    const { data: bid } = await supabaseClient
      .from('bids')
      .select('tasker_id')
      .eq('id', task.accepted_bid_id)
      .single();

    // Create notifications for both parties and admins
    const notifications = [];

    // Notify client
    notifications.push({
      user_id: task.client_id,
      type: 'task_status_changed',
      title: 'Issue Escalated',
      message: `Your issue for "${task.title}" has been escalated. Our team will review and make a decision within 48 hours.`,
      task_id: taskId,
      metadata: { escalated: true },
    });

    // Notify tasker
    if (bid?.tasker_id) {
      notifications.push({
        user_id: bid.tasker_id,
        type: 'task_status_changed',
        title: 'Issue Escalated for Review',
        message: `The issue for "${task.title}" has been escalated to marketplace review. Our team will make a decision within 48 hours.`,
        task_id: taskId,
        metadata: { escalated: true },
      });
    }

    // Insert notifications
    if (notifications.length > 0) {
      const { error: notifError } = await supabaseAdmin
        .from('notifications')
        .insert(notifications);
      
      if (notifError) {
        console.error('Failed to create notifications:', notifError);
      }
    }

    console.log('Issue escalated successfully');

    return new Response(
      JSON.stringify({
        success: true,
        amendmentId: amendment.id,
        message: 'Issue escalated to marketplace review',
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error escalating issue:', error);
    const errorMessage = error instanceof Error ? error.message : 'Internal server error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
