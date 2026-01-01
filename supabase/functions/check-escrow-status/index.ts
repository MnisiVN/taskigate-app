import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.58.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
};

/**
 * Master Status Mapping (Single Source of Truth):
 * 
 * TradeSafe State       → Escrow Status      → Task Status
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 * CREATED               → pending_deposit    → assigned_not_funded
 * AWAITING_FUNDS        → pending_deposit    → assigned_not_funded
 * FUNDS_RECEIVED        → escrow_funded      → assigned_funded
 * FUNDS_DEPOSITED       → escrow_funded      → assigned_funded
 * INITIATED             → in_progress        → in_progress
 * IN_PROGRESS           → in_progress        → in_progress
 * DELIVERED (internal)  → releasable         → awaiting_review
 * FUNDS_RELEASED        → released           → completed
 * COMPLETED             → released           → completed
 * CANCELLED/REFUNDED    → refunded           → cancelled
 * DISPUTED              → disputed           → disputed
 */

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } }
    );

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) return json({ error: 'Unauthorized' }, 401);

    const body = await req.json().catch(() => ({}));
    const taskId = body?.taskId ?? null;
    if (!taskId) return json({ error: 'Task ID is required' }, 400);

    console.log('🔍 Checking escrow status for task:', taskId);

    // Get escrow record
    const { data: escrow, error: escrowError } = await supabase
      .from('escrows')
      .select('id, status, provider_ref, ref_id, ref_type')
      .eq('ref_id', taskId)
      .eq('ref_type', 'task')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (escrowError) throw escrowError;
    if (!escrow) return json({ error: 'Escrow not found' }, 404);

    console.log('📋 Current escrow:', { id: escrow.id, status: escrow.status, provider_ref: escrow.provider_ref });

    // If already released, no need to check
    if (escrow.status === 'released') {
      return json({ success: true, status: escrow.status, updated: false });
    }

    // Query TradeSafe for transaction status
    const { data: queryResult, error: queryError } = await supabase.functions.invoke('tradesafe-query', {
      body: {
        query: `query { transaction(id: "${escrow.provider_ref.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}") { id state allocations { state } } }`,
        variables: {}
      }
    });

    if (queryError) {
      console.error('❌ TradeSafe query error:', queryError);
      throw new Error(queryError.message || 'Failed to query TradeSafe');
    }

    console.log('📊 TradeSafe response:', queryResult);

    const transaction = queryResult?.transaction;
    if (!transaction) return json({ success: true, status: escrow.status, updated: false });

    // Determine new status based on TradeSafe state
    let newEscrowStatus = escrow.status;
    let newTaskStatus: string | null = null;

    const state = transaction.state;
    const allocationState = transaction.allocations?.[0]?.state;

    console.log('🔄 Transaction details:', { state, allocationState });

    // Map TradeSafe state to local status using master mapping
    if (state === 'FUNDS_RECEIVED' || state === 'FUNDS_DEPOSITED') {
      newEscrowStatus = 'escrow_funded';
      newTaskStatus = 'assigned_funded';
    } else if (allocationState === 'INITIATED' || allocationState === 'IN_PROGRESS' || state === 'IN_PROGRESS') {
      newEscrowStatus = 'in_progress';
      newTaskStatus = 'in_progress';
    } else if (state === 'FUNDS_RELEASED' || state === 'RELEASED' || state === 'COMPLETED' || allocationState === 'ACCEPTED') {
      newEscrowStatus = 'released';
      newTaskStatus = 'completed';
    } else if (allocationState === 'DELIVERED') {
      newEscrowStatus = 'releasable';
      newTaskStatus = 'awaiting_review';
    } else if (state === 'DISPUTED') {
      newEscrowStatus = 'disputed';
      newTaskStatus = 'disputed';
    } else if (state === 'REFUNDED') {
      newEscrowStatus = 'refunded';
      newTaskStatus = 'cancelled';
    }

    // Update if status changed
    if (newEscrowStatus !== escrow.status) {
      console.log('✅ Updating escrow status:', { from: escrow.status, to: newEscrowStatus });

      // Use service role for update
      const supabaseAdmin = createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
      );

      await supabaseAdmin
        .from('escrows')
        .update({ status: newEscrowStatus })
        .eq('id', escrow.id);

      if (newTaskStatus) {
        console.log('✅ Updating task status:', newTaskStatus);
        await supabaseAdmin
          .from('tasks')
          .update({ status: newTaskStatus })
          .eq('id', taskId);
      }

      return json({ success: true, status: newEscrowStatus, updated: true });
    }

    return json({ success: true, status: escrow.status, updated: false });
  } catch (error) {
    console.error('❌ Error in check-escrow-status:', error);
    return json({ error: error instanceof Error ? error.message : 'Internal server error' }, 500);
  }
});

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}
