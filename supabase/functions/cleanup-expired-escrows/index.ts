import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.58.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const JOB_NAME = 'cleanup-expired-escrows';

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
    console.log('Starting cleanup of expired escrows...');

    // Find escrows that have been in pending_deposit for more than 48 hours
    const expirationTime = new Date();
    expirationTime.setHours(expirationTime.getHours() - 48);

    // Note: We can't use join syntax since there's no FK between escrows and tasks
    const { data: expiredEscrows, error: fetchError } = await supabaseClient
      .from('escrows')
      .select('id, ref_id, ref_type, payer_id, payee_id, amount, created_at')
      .eq('status', 'pending_deposit')
      .eq('ref_type', 'task')
      .lt('created_at', expirationTime.toISOString());

    if (fetchError) {
      console.error('Error fetching expired escrows:', fetchError);
      throw fetchError;
    }

    console.log(`Found ${expiredEscrows?.length || 0} expired escrows`);

    if (!expiredEscrows || expiredEscrows.length === 0) {
      // Update job run as completed with no items
      if (jobRunId) {
        await supabaseClient
          .from('job_runs')
          .update({
            status: 'completed',
            completed_at: new Date().toISOString(),
            items_processed: 0,
            errors_count: 0,
            result_summary: { message: 'No expired escrows found' },
          })
          .eq('id', jobRunId);
      }

      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'No expired escrows found',
          cleaned: 0 
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const cleanupResults = [];

    for (const escrow of expiredEscrows) {
      try {
        console.log(`Processing expired escrow ${escrow.id} for task ${escrow.ref_id}`);
        
        // Fetch the related task separately (no FK relationship exists)
        const { data: task, error: taskFetchError } = await supabaseClient
          .from('tasks')
          .select('id, title, client_id, accepted_bid_id, status')
          .eq('id', escrow.ref_id)
          .single();
        
        if (taskFetchError || !task) {
          console.log(`No task found for escrow ${escrow.id}, skipping`);
          continue;
        }

        // Update escrow status to failed (expired is not a valid enum value)
        const { error: escrowError } = await supabaseClient
          .from('escrows')
          .update({ status: 'failed', updated_at: new Date().toISOString() })
          .eq('id', escrow.id);

        if (escrowError) {
          console.error(`Error updating escrow ${escrow.id}:`, escrowError);
          throw escrowError;
        }

        // Cancel the task (client failed to pay within 48 hours)
        const { error: taskError } = await supabaseClient
          .from('tasks')
          .update({ 
            status: 'cancelled',
            accepted_bid_id: null,
            updated_at: new Date().toISOString()
          })
          .eq('id', task.id);

        if (taskError) {
          console.error(`Error updating task ${task.id}:`, taskError);
          throw taskError;
        }

        // Reject the accepted bid
        if (task.accepted_bid_id) {
          const { error: bidError } = await supabaseClient
            .from('bids')
            .update({ 
              status: 'rejected',
              updated_at: new Date().toISOString()
            })
            .eq('id', task.accepted_bid_id);

          if (bidError) {
            console.error(`Error updating bid ${task.accepted_bid_id}:`, bidError);
            throw bidError;
          }
        }

        cleanupResults.push({
          escrowId: escrow.id,
          taskId: task.id,
          taskTitle: task.title,
          status: 'cleaned',
        });

        console.log(`Successfully cleaned up escrow ${escrow.id}`);

        // Get client and tasker profiles for notification
        const { data: clientProfile } = await supabaseClient
          .from('profiles')
          .select('first_name, last_name')
          .eq('user_id', task.client_id)
          .single();

        const { data: taskerProfile } = await supabaseClient
          .from('profiles')
          .select('first_name, last_name, user_id')
          .eq('user_id', escrow.payee_id)
          .single();

        // Log for potential notification system
        console.log('Payment timeout notification needed:', {
          client: {
            id: task.client_id,
            name: clientProfile ? `${clientProfile.first_name} ${clientProfile.last_name}` : 'Unknown',
          },
          tasker: {
            id: escrow.payee_id,
            name: taskerProfile ? `${taskerProfile.first_name} ${taskerProfile.last_name}` : 'Unknown',
          },
          task: {
            id: task.id,
            title: task.title,
          },
          message: `Task "${task.title}" has been cancelled due to payment timeout. The client failed to complete payment within 48 hours.`
        });

      } catch (error) {
        console.error(`Error processing escrow ${escrow.id}:`, error);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        cleanupResults.push({
          escrowId: escrow.id,
          taskId: escrow.ref_id,
          status: 'error',
          error: errorMessage,
        });
      }
    }

    const successCount = cleanupResults.filter(r => r.status === 'cleaned').length;
    const errorCount = cleanupResults.filter(r => r.status === 'error').length;

    console.log(`Cleanup complete: ${successCount} succeeded, ${errorCount} failed`);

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
            cleaned: successCount, 
            errors: errorCount, 
            results: cleanupResults 
          },
        })
        .eq('id', jobRunId);
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        cleaned: successCount,
        errors: errorCount,
        results: cleanupResults
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in cleanup-expired-escrows:', error);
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
