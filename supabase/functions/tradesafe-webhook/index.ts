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
    // Read raw body once for better logging / potential signature verification
    const raw = await req.text();
    let payload: any;
    try {
      payload = JSON.parse(raw || '{}');
    } catch {
      console.error('Webhook: invalid JSON');
      return json({ error: 'Invalid JSON' }, 400);
    }

    console.log('TradeSafe webhook received:', JSON.stringify(payload, null, 2));

    // ---- Extract robustly (supports both event-style and state-style) ------
    // Event style: { event, data: { id, reference, state, balance } }
    // State style:  { type, id, reference, state, balance }
    const event: string | null = payload.event ?? null;
    const data = payload.data ?? {};
    const transactionId: string | null =
      data.id ??
      payload.id ??
      data.transactionId ??
      payload.transactionId ??
      data.transaction_id ??
      payload.transaction_id ??
      null;

    const stateRaw: string | null =
      data.state ?? payload.state ?? data.status ?? payload.status ?? null;
    const state = typeof stateRaw === 'string' ? stateRaw.toUpperCase() : null;

    const reference: string | null =
      data.reference ?? payload.reference ?? data.ref ?? payload.ref ?? null;

    const balance: number | null =
      typeof (data.balance ?? payload.balance) === 'number'
        ? (data.balance ?? payload.balance)
        : null;

    // Extract allocation state (for delivery tracking)
    const allocations = data.allocations ?? payload.allocations ?? [];
    const allocationState: string | null = 
      allocations.length > 0 && allocations[0].state 
        ? String(allocations[0].state).toUpperCase() 
        : null;

    if (!transactionId && !reference) {
      console.error('Webhook: No transaction ID or reference in payload');
      return json({ error: 'Missing transaction identifier' }, 400);
    }

    // ---- Map to local statuses --------------------------------------------
    // Local escrow statuses: 'pending_deposit' | 'escrow_funded' | 'released' | 'failed'
    // Task statuses (optional): 'assigned' | 'funded' | 'in_progress' | 'awaiting_review' | 'completed' | 'cancelled'
    const { escrowStatus: mappedEscrow, taskStatus: mappedTask } = mapToLocalStatus(event, state, allocationState, balance);
    console.log('Status mapping', { event, state, allocationState, balance, mappedEscrow, mappedTask });

    // ---- DB (use SERVICE ROLE for webhooks) --------------------------------
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '' // service role to bypass RLS
    );

    // 1) Try precise match by provider_ref (TradeSafe tx id)
    let escrowRow: { id: string; status: string; ref_type: string; ref_id: string } | null = null;

    if (transactionId) {
      const { data: escByProvider, error } = await supabase
        .from('escrows')
        .select('id, status, ref_type, ref_id')
        .eq('provider_ref', transactionId)
        .maybeSingle();

      if (error) {
        console.error('Webhook: DB error (provider_ref lookup):', error);
        return json({ error: 'DB error' }, 500);
      }
      if (escByProvider) escrowRow = escByProvider as any;
    }

    // 2) Fallback by reference "task-<uuid>"
    if (!escrowRow && reference) {
      const [ref_type, ...rest] = String(reference).split('-');
      const ref_id = rest.join('-'); // keep dashes intact
      if (ref_type && ref_id) {
        const { data: escByRef, error } = await supabase
          .from('escrows')
          .select('id, status, ref_type, ref_id')
          .eq('ref_type', ref_type)
          .eq('ref_id', ref_id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (error) {
          console.error('Webhook: DB error (reference lookup):', error);
          return json({ error: 'DB error' }, 500);
        }
        if (escByRef) escrowRow = escByRef as any;
      }
    }

    if (!escrowRow) {
      console.warn('Webhook: Escrow not found', { transactionId, reference, state, event });
      // Choose 200 to avoid retry storms; you can switch to 404 if you prefer re-delivery
      return json({ success: true, note: 'Escrow not found' });
    }

    console.log('Escrow found:', escrowRow);

    // ---- Update escrow status if needed ------------------------------------
    if (mappedEscrow && escrowRow.status !== mappedEscrow) {
      const { data: escUpdated, error: upErr } = await supabase
        .from('escrows')
        .update({ status: mappedEscrow, updated_at: new Date().toISOString() })
        .eq('id', escrowRow.id)
        .select('id,status')
        .single();

      if (upErr) {
        console.error('Webhook: DB update error (escrow):', upErr);
        return json({ error: 'DB error' }, 500);
      }
      console.log(`Escrow ${escUpdated?.id ?? escrowRow.id} -> ${escUpdated?.status ?? mappedEscrow}`);
    } else {
      console.log(`Escrow ${escrowRow.id} unchanged (${escrowRow.status})`);
    }

    if (mappedTask) {
      const { data: taskUpdated, error: taskErr } = await supabase
        .from('tasks')
        .update({ status: mappedTask, updated_at: new Date().toISOString() })
        .eq('id', escrowRow.ref_id)
        .select('id,status')
        .single();

      if (taskErr) {
        console.error('Webhook: DB update error (task):', taskErr);
        // Still return 200 to avoid retries; log for follow-up
      } else {
        console.log(`Task ${taskUpdated?.id ?? escrowRow.ref_id} -> ${taskUpdated?.status ?? mappedTask}`);
      }

      // On completion: record wallet ledger entries for earnings
      if (mappedTask === 'completed' && escrowRow.ref_type === 'task') {
        try {
          // Get task details
          const { data: task, error: taskFetchErr } = await supabase
            .from('tasks')
            .select('id, client_id, accepted_bid_id')
            .eq('id', escrowRow.ref_id)
            .single();

          if (taskFetchErr || !task || !task.accepted_bid_id) {
            console.error('Webhook: Error fetching task for ledger:', taskFetchErr);
          } else {
            // Get bid details
            const { data: bid, error: bidErr } = await supabase
              .from('bids')
              .select('tasker_id, amount')
              .eq('id', task.accepted_bid_id)
              .single();

            if (bidErr || !bid) {
              console.error('Webhook: Error fetching bid for ledger:', bidErr);
            } else {
              const taskerId = bid.tasker_id;
              const amount = Number(bid.amount);

              // Get tasker's wallet
              const { data: taskerWallet, error: walletErr } = await supabase
                .from('wallets')
                .select('id')
                .eq('user_id', taskerId)
                .single();

              if (walletErr || !taskerWallet) {
                console.error('Webhook: Error fetching tasker wallet:', walletErr);
              } else {
                // Record earnings in wallet ledger
                const { error: ledgerErr } = await supabase
                  .from('wallet_ledger')
                  .insert({
                    wallet_id: taskerWallet.id,
                    type: 'release',
                    amount: amount,
                    ref_type: 'task',
                    ref_id: task.id,
                    meta: { task_id: task.id, escrow_id: escrowRow.id }
                  });

                if (ledgerErr) {
                  console.error('Webhook: Error creating ledger entry:', ledgerErr);
                } else {
                  console.log(`Wallet ledger entry created: ${amount} for tasker ${taskerId}`);
                }
              }
            }
          }
        } catch (ledgerError) {
          console.error('Webhook: Exception creating ledger entry:', ledgerError);
        }
      }

      // On failure/cancel, clear accepted bid and reject it
      if (mappedTask === 'cancelled') {
        const { error: clearErr } = await supabase
          .from('tasks')
          .update({ accepted_bid_id: null })
          .eq('id', escrowRow.ref_id);
        if (clearErr) console.error('Webhook: DB update error (clear accepted bid):', clearErr);

        const { error: rejectErr } = await supabase
          .from('bids')
          .update({ status: 'rejected' })
          .eq('task_id', escrowRow.ref_id)
          .eq('status', 'accepted');
        if (rejectErr) console.error('Webhook: DB update error (reject bid):', rejectErr);
      }
    }

    return json({ success: true });
  } catch (err) {
    console.error('Error in tradesafe-webhook function:', err);
    const msg = err instanceof Error ? err.message : 'Internal server error';
    return json({ error: msg }, 500);
  }
});

/* ----------------------------- helpers ----------------------------------- */

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

/**
 * Map TradeSafe event / state / allocation state / balance to local escrow + task statuses
 * - Task status remains 'assigned' when funded - we track funding via escrow table
 * - Allocation state INITIATED means delivery started -> task becomes 'in_progress'
 * - Allocation state DELIVERED means completion requested -> task becomes 'awaiting_review'
 */
function mapToLocalStatus(
  event: string | null,
  state: string | null,
  allocationState: string | null,
  balance: number | null
): {
  escrowStatus: 'pending_deposit' | 'escrow_funded' | 'released' | 'failed' | null;
  taskStatus: 'assigned' | 'funded' | 'in_progress' | 'awaiting_review' | 'completed' | 'cancelled' | null;
} {
  // Default
  let escrowStatus: 'pending_deposit' | 'escrow_funded' | 'released' | 'failed' | null = null;
  let taskStatus: 'assigned' | 'funded' | 'in_progress' | 'awaiting_review' | 'completed' | 'cancelled' | null = null;

  // Event takes precedence if present
  switch ((event || '').toLowerCase()) {
    case 'transaction.funded':
    case 'transaction.deposit_completed':
      escrowStatus = 'escrow_funded';
      taskStatus = null; // Keep task as assigned, check escrow for tab filtering
      return { escrowStatus, taskStatus };
    case 'transaction.completed':
      escrowStatus = 'released';
      taskStatus = 'completed';
      return { escrowStatus, taskStatus };
    case 'transaction.failed':
    case 'transaction.cancelled':
      escrowStatus = 'failed';
      taskStatus = 'cancelled';
      return { escrowStatus, taskStatus };
    default:
      // Fall through to state/balance mapping
      break;
  }

  // Check for funds released first (state indicates release regardless of balance)
  if (state === 'FUNDS_RELEASED' || state === 'RELEASED' || state === 'COMPLETED') {
    return { escrowStatus: 'released', taskStatus: 'completed' };
  }

  // Check allocation state (most specific)
  switch (allocationState || '') {
    case 'INITIATED':
      // Delivery started - task is in progress
      return { escrowStatus: 'escrow_funded', taskStatus: 'in_progress' };
    case 'DELIVERED':
      // If we have a release state already, it's completed; otherwise awaiting review
      if (state === 'FUNDS_RELEASED' || state === 'RELEASED' || state === 'COMPLETED' || balance === 0) {
        return { escrowStatus: 'released', taskStatus: 'completed' };
      }
      return { escrowStatus: 'escrow_funded', taskStatus: 'awaiting_review' };
    case 'ACCEPTED':
      // Client accepted - task completed
      return { escrowStatus: 'released', taskStatus: 'completed' };
  }

  // Heuristic: if money is in, it's funded
  if (typeof balance === 'number' && balance > 0) {
    return { escrowStatus: 'escrow_funded', taskStatus: null };
  }

  // State mapping (uppercased already by caller)
  switch (state || '') {
    case 'FUNDED':
    case 'FUNDS_RECEIVED':
    case 'DEPOSIT_COMPLETED':
      escrowStatus = 'escrow_funded';
      taskStatus = null; // Keep task as assigned, check escrow for tab filtering
      break;

    case 'COMPLETED':
    case 'RELEASED':
      escrowStatus = 'released';
      taskStatus = 'completed';
      break;

    case 'FAILED':
    case 'CANCELLED':
    case 'CANCELED':
      escrowStatus = 'failed';
      taskStatus = 'cancelled';
      break;

    // CREATED / PENDING / AWAITING_DEPOSIT / etc.
    default:
      escrowStatus = 'pending_deposit';
      // keep task as-is (no change)
      break;
  }
  return { escrowStatus, taskStatus };
}
