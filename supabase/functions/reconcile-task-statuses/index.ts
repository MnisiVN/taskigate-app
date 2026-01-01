import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.58.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

/**
 * Master Status Mapping (Single Source of Truth):
 * 
 * TradeSafe Allocation  → Expected Task Statuses           → Correct Task Status  → Escrow Status
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 * INITIATED             → assigned_funded, in_progress     → in_progress          → in_progress
 * IN_PROGRESS           → in_progress, awaiting_review...  → in_progress          → in_progress
 * COMPLETE              → awaiting_review, amendment_...   → awaiting_review      → releasable
 * DELIVERED             → completed                        → completed            → released
 */

// Mapping of TradeSafe allocation states to expected task statuses
const ALLOCATION_STATE_TO_TASK_STATUS: Record<string, string[]> = {
  'INITIATED': ['assigned_funded', 'in_progress'],
  'IN_PROGRESS': ['in_progress', 'completion_requested', 'awaiting_review', 'amendment_requested', 'amendment_approved'],
  'COMPLETE': ['completion_requested', 'awaiting_review', 'amendment_requested', 'amendment_approved'],
  'DELIVERED': ['completed'],
};

// What status to set when there's a mismatch
const ALLOCATION_STATE_TO_CORRECT_STATUS: Record<string, string> = {
  'INITIATED': 'in_progress',
  'IN_PROGRESS': 'in_progress',
  'COMPLETE': 'awaiting_review',
  'DELIVERED': 'completed',
};

// What escrow status corresponds to each allocation state
const ALLOCATION_STATE_TO_ESCROW_STATUS: Record<string, string> = {
  'INITIATED': 'in_progress',
  'IN_PROGRESS': 'in_progress',
  'COMPLETE': 'releasable',
  'DELIVERED': 'released',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Check if user is admin (optional - can be called by cron too)
    const authHeader = req.headers.get('Authorization');
    if (authHeader) {
      const supabaseClient = createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_ANON_KEY') ?? '',
        { global: { headers: { Authorization: authHeader } } }
      );
      
      const { data: { user } } = await supabaseClient.auth.getUser();
      if (user) {
        const { data: profile } = await supabaseClient
          .from('profiles')
          .select('role')
          .eq('user_id', user.id)
          .single();
        
        if (profile?.role !== 'admin') {
          return new Response(
            JSON.stringify({ error: 'Admin access required' }),
            { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
      }
    }

    const { dryRun = true, taskIds } = await req.json().catch(() => ({ dryRun: true }));

    console.log(`Starting task status reconciliation (dryRun: ${dryRun})`);

    // Get all tasks with escrows that are in active states (using new status names)
    let query = supabaseAdmin
      .from('tasks')
      .select(`
        id,
        status,
        title,
        client_id,
        escrows!inner(id, provider_ref, status)
      `)
      .not('status', 'in', '(open,cancelled,completed,cancelled_pending_refund)')
      .not('escrows.provider_ref', 'is', null);

    if (taskIds && Array.isArray(taskIds) && taskIds.length > 0) {
      query = query.in('id', taskIds);
    }

    const { data: tasks, error: tasksError } = await query;

    if (tasksError) {
      console.error('Failed to fetch tasks:', tasksError);
      return new Response(
        JSON.stringify({ error: 'Failed to fetch tasks' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Found ${tasks?.length || 0} tasks to check`);

    if (!tasks || tasks.length === 0) {
      return new Response(
        JSON.stringify({ success: true, message: 'No tasks to reconcile', results: [] }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get TradeSafe access token
    const accessToken = await getTradeSafeAccessToken();

    const results: Array<{
      taskId: string;
      title: string;
      currentStatus: string;
      tradeSafeState: string;
      expectedStatuses: string[];
      action: string;
      newStatus?: string;
      error?: string;
    }> = [];

    for (const task of tasks) {
      const escrow = Array.isArray(task.escrows) ? task.escrows[0] : task.escrows;
      if (!escrow?.provider_ref) {
        results.push({
          taskId: task.id,
          title: task.title,
          currentStatus: task.status,
          tradeSafeState: 'N/A',
          expectedStatuses: [],
          action: 'skipped',
          error: 'No TradeSafe reference'
        });
        continue;
      }

      try {
        // Get TradeSafe allocation state
        const allocationState = await getTransactionAllocationState(accessToken, escrow.provider_ref);
        
        const expectedStatuses = ALLOCATION_STATE_TO_TASK_STATUS[allocationState] || [];
        const isAligned = expectedStatuses.includes(task.status);

        if (isAligned) {
          results.push({
            taskId: task.id,
            title: task.title,
            currentStatus: task.status,
            tradeSafeState: allocationState,
            expectedStatuses,
            action: 'ok'
          });
        } else {
          const correctStatus = ALLOCATION_STATE_TO_CORRECT_STATUS[allocationState];
          
          if (!dryRun && correctStatus) {
            // Update the task status
            const { error: updateError } = await supabaseAdmin
              .from('tasks')
              .update({ status: correctStatus })
              .eq('id', task.id);

            if (updateError) {
              results.push({
                taskId: task.id,
                title: task.title,
                currentStatus: task.status,
                tradeSafeState: allocationState,
                expectedStatuses,
                action: 'error',
                error: updateError.message
              });
            } else {
              // Also update escrow status if needed
              const escrowStatus = ALLOCATION_STATE_TO_ESCROW_STATUS[allocationState];
              
              if (escrowStatus) {
                await supabaseAdmin
                  .from('escrows')
                  .update({ status: escrowStatus })
                  .eq('id', escrow.id);
              }

              // Clear completion evidence if reverting to assigned_funded
              if (correctStatus === 'assigned_funded') {
                await supabaseAdmin
                  .from('tasks')
                  .update({ 
                    completion_requested_at: null,
                    completion_evidence: []
                  })
                  .eq('id', task.id);
              }

              results.push({
                taskId: task.id,
                title: task.title,
                currentStatus: task.status,
                tradeSafeState: allocationState,
                expectedStatuses,
                action: 'fixed',
                newStatus: correctStatus
              });
            }
          } else {
            results.push({
              taskId: task.id,
              title: task.title,
              currentStatus: task.status,
              tradeSafeState: allocationState,
              expectedStatuses,
              action: dryRun ? 'would_fix' : 'no_mapping',
              newStatus: correctStatus
            });
          }
        }
      } catch (err) {
        console.error(`Error checking task ${task.id}:`, err);
        results.push({
          taskId: task.id,
          title: task.title,
          currentStatus: task.status,
          tradeSafeState: 'error',
          expectedStatuses: [],
          action: 'error',
          error: err instanceof Error ? err.message : 'Unknown error'
        });
      }
    }

    const summary = {
      total: results.length,
      ok: results.filter(r => r.action === 'ok').length,
      fixed: results.filter(r => r.action === 'fixed').length,
      wouldFix: results.filter(r => r.action === 'would_fix').length,
      errors: results.filter(r => r.action === 'error').length,
      skipped: results.filter(r => r.action === 'skipped').length,
    };

    console.log('Reconciliation complete:', summary);

    return new Response(
      JSON.stringify({ 
        success: true, 
        dryRun,
        summary,
        results 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in reconciliation:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

async function getTradeSafeAccessToken(): Promise<string> {
  const clientId = Deno.env.get('TRADESAFE_CLIENT_ID');
  const clientSecret = Deno.env.get('TRADESAFE_CLIENT_SECRET');
  const authUrl = 'https://auth.tradesafe.co.za/oauth/token';

  const response = await fetch(authUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
    body: JSON.stringify({
      grant_type: 'client_credentials',
      client_id: clientId,
      client_secret: clientSecret,
      scope: '*',
    }),
  });

  if (!response.ok) {
    throw new Error(`Failed to get TradeSafe access token: ${response.status}`);
  }

  const data = await response.json();
  return data.access_token;
}

async function getTransactionAllocationState(accessToken: string, transactionId: string): Promise<string> {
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
          state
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
    throw new Error(data.errors[0]?.message || 'GraphQL error');
  }

  const allocations = data.data?.transaction?.allocations;
  if (!allocations || allocations.length === 0) {
    throw new Error('No allocations found');
  }

  return allocations[0].state;
}
