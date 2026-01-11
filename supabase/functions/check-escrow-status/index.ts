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

    // Get escrow record with platform_fee_percent
    const { data: escrow, error: escrowError } = await supabase
      .from('escrows')
      .select('id, status, provider_ref, ref_id, ref_type, amount, payee_id, platform_fee_percent')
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
    let shouldCreateHoldEntry = false;

    const state = transaction.state;
    const allocationState = transaction.allocations?.[0]?.state;

    console.log('🔄 Transaction details:', { state, allocationState });

    // Use service role for updates
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Map TradeSafe state to local status using master mapping
    if (state === 'FUNDS_RECEIVED' || state === 'FUNDS_DEPOSITED') {
      newEscrowStatus = 'escrow_funded';
      newTaskStatus = 'assigned_funded';
      // This is when we need to create the hold entry
      shouldCreateHoldEntry = escrow.status !== 'escrow_funded';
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

      // === CREATE HOLD ENTRY WHEN ESCROW IS FUNDED ===
      if (shouldCreateHoldEntry && escrow.payee_id) {
        console.log('💰 Creating hold entry for funded escrow');
        
        // Calculate NET amount (what tasker will actually receive)
        const grossAmount = Number(escrow.amount);
        const platformFeePercent = escrow.platform_fee_percent ?? 14;
        const platformFee = grossAmount * (platformFeePercent / 100);
        const netAmount = grossAmount - platformFee;
        
        // Get tasker's wallet
        const { data: wallet, error: walletErr } = await supabaseAdmin
          .from('wallets')
          .select('id')
          .eq('user_id', escrow.payee_id)
          .single();

        if (!walletErr && wallet) {
          const eventId = `check-escrow-${escrow.id}-${Date.now()}`;
          
          // Create hold entry using the DB function
          const { error: ledgerErr } = await supabaseAdmin
            .rpc('insert_ledger_entry', {
              p_wallet_id: wallet.id,
              p_type: 'hold',
              p_amount: netAmount, // Use NET amount - what tasker will receive
              p_direction: 'IN',
              p_ref_type: 'escrow',
              p_ref_id: escrow.id,
              p_external_provider: 'CHECK_ESCROW',
              p_external_event_id: `${eventId}-hold`,
              p_external_reference: escrow.provider_ref,
              p_meta: { 
                task_id: taskId, 
                escrow_id: escrow.id, 
                gross_amount: grossAmount,
                platform_fee: platformFee,
                net_amount: netAmount,
                pending_earnings: true 
              },
              p_occurred_at: new Date().toISOString()
            });

          if (ledgerErr) {
            // Skip duplicates (idempotency)
            if (ledgerErr.code === '23505' || ledgerErr.message?.includes('duplicate')) {
              console.log('Hold entry already exists (idempotent)');
            } else {
              console.error('Error creating hold entry:', ledgerErr);
            }
          } else {
            console.log(`✅ Hold entry created for tasker: net=${netAmount} (gross=${grossAmount}, fee=${platformFee})`);
          }
        } else {
          console.error('Wallet not found for tasker:', escrow.payee_id);
        }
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
