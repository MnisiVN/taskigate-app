import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.58.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const correlationId = crypto.randomUUID();
  console.log(`[${correlationId}] Webhook request received`);

  try {
    // Verify webhook secret from query parameter
    const url = new URL(req.url);
    const secretParam = url.searchParams.get('secret');
    const webhookSecret = Deno.env.get('TRADESAFE_WEBHOOK_SECRET');
    
    if (!webhookSecret) {
      console.error(`[${correlationId}] TRADESAFE_WEBHOOK_SECRET not configured`);
      return json({ error: 'Webhook not configured' }, 500);
    }
    
    if (secretParam !== webhookSecret) {
      console.error(`[${correlationId}] Invalid webhook secret`);
      return json({ error: 'Unauthorized' }, 401);
    }
    
    console.log(`[${correlationId}] Webhook secret verified`);

    // Parse request body
    const raw = await req.text();
    let payload: any;
    try {
      payload = JSON.parse(raw || '{}');
    } catch {
      console.error(`[${correlationId}] Invalid JSON`);
      return json({ error: 'Invalid JSON' }, 400);
    }

    console.log(`[${correlationId}] TradeSafe webhook payload:`, JSON.stringify(payload, null, 2));

    // ---- Extract robustly (supports both event-style and state-style) ------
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

    // Generate a unique event ID for idempotency (include allocation state to handle state changes)
    const eventId = payload.webhook_id ?? payload.event_id ?? 
      `${transactionId ?? 'unknown'}-${event ?? state ?? 'unknown'}-${allocationState ?? 'noalloc'}`;

    if (!transactionId && !reference) {
      console.error(`[${correlationId}] No transaction ID or reference in payload`);
      return json({ error: 'Missing transaction identifier' }, 400);
    }

    // ---- DB (use SERVICE ROLE for webhooks) --------------------------------
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // ---- INBOX PATTERN: Check for duplicates first -------------------------
    const { data: existingInbox, error: inboxCheckErr } = await supabase
      .from('webhook_inbox')
      .select('id, status')
      .eq('provider', 'TRADESAFE')
      .eq('event_id', eventId)
      .maybeSingle();

    if (inboxCheckErr) {
      console.error(`[${correlationId}] Error checking inbox:`, inboxCheckErr);
    }

    if (existingInbox) {
      console.log(`[${correlationId}] Duplicate webhook detected (${eventId}), returning OK`);
      return json({ success: true, note: 'Already processed' });
    }

    // Insert into inbox
    const { error: inboxInsertErr } = await supabase
      .from('webhook_inbox')
      .insert({
        provider: 'TRADESAFE',
        event_id: eventId,
        event_type: event ?? state ?? 'unknown',
        payload: payload,
        status: 'pending',
        received_at: new Date().toISOString()
      });

    if (inboxInsertErr) {
      // If unique constraint violation, it's a duplicate
      if (inboxInsertErr.code === '23505') {
        console.log(`[${correlationId}] Duplicate webhook (constraint), returning OK`);
        return json({ success: true, note: 'Already processed' });
      }
      console.error(`[${correlationId}] Error inserting inbox:`, inboxInsertErr);
    }

    // ---- Map to local statuses --------------------------------------------
    const { escrowStatus: mappedEscrow, taskStatus: mappedTask, ledgerAction } = mapToLocalStatus(event, state, allocationState, balance);
    console.log(`[${correlationId}] Status mapping`, { event, state, allocationState, balance, mappedEscrow, mappedTask, ledgerAction });

    // 1) Try precise match by provider_ref (TradeSafe tx id)
    let escrowRow: { id: string; status: string; ref_type: string; ref_id: string; amount: number; payee_id: string; payer_id: string; platform_fee_percent?: number } | null = null;

    if (transactionId) {
      const { data: escByProvider, error } = await supabase
        .from('escrows')
        .select('id, status, ref_type, ref_id, amount, payee_id, payer_id, platform_fee_percent')
        .eq('provider_ref', transactionId)
        .maybeSingle();

      if (error) {
        console.error(`[${correlationId}] DB error (provider_ref lookup):`, error);
        await markInboxFailed(supabase, eventId, error.message);
        return json({ error: 'DB error' }, 500);
      }
      if (escByProvider) escrowRow = escByProvider as any;
    }

    // 2) Fallback by reference "task-<uuid>"
    if (!escrowRow && reference) {
      const [ref_type, ...rest] = String(reference).split('-');
      const ref_id = rest.join('-');
      if (ref_type && ref_id) {
        const { data: escByRef, error } = await supabase
          .from('escrows')
          .select('id, status, ref_type, ref_id, amount, payee_id, payer_id, platform_fee_percent')
          .eq('ref_type', ref_type)
          .eq('ref_id', ref_id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (error) {
          console.error(`[${correlationId}] DB error (reference lookup):`, error);
          await markInboxFailed(supabase, eventId, error.message);
          return json({ error: 'DB error' }, 500);
        }
        if (escByRef) escrowRow = escByRef as any;
      }
    }

    if (!escrowRow) {
      console.warn(`[${correlationId}] Escrow not found`, { transactionId, reference, state, event });
      await markInboxProcessed(supabase, eventId);
      return json({ success: true, note: 'Escrow not found' });
    }

    console.log(`[${correlationId}] Escrow found:`, escrowRow);

    // ---- Update escrow status if needed ------------------------------------
    if (mappedEscrow && escrowRow.status !== mappedEscrow) {
      const { data: escUpdated, error: upErr } = await supabase
        .from('escrows')
        .update({ status: mappedEscrow, updated_at: new Date().toISOString() })
        .eq('id', escrowRow.id)
        .select('id,status')
        .single();

      if (upErr) {
        console.error(`[${correlationId}] DB update error (escrow):`, upErr);
        await markInboxFailed(supabase, eventId, upErr.message);
        return json({ error: 'DB error' }, 500);
      }
      console.log(`[${correlationId}] Escrow ${escUpdated?.id ?? escrowRow.id} -> ${escUpdated?.status ?? mappedEscrow}`);
    } else {
      console.log(`[${correlationId}] Escrow ${escrowRow.id} unchanged (${escrowRow.status})`);
    }

    if (mappedTask) {
      const { data: taskUpdated, error: taskErr } = await supabase
        .from('tasks')
        .update({ status: mappedTask, updated_at: new Date().toISOString() })
        .eq('id', escrowRow.ref_id)
        .select('id,status')
        .single();

      if (taskErr) {
        console.error(`[${correlationId}] DB update error (task):`, taskErr);
      } else {
        console.log(`[${correlationId}] Task ${taskUpdated?.id ?? escrowRow.ref_id} -> ${taskUpdated?.status ?? mappedTask}`);
      }
    }

    // ---- Create ledger entries based on action -----------------------------
    if (ledgerAction && escrowRow.ref_type === 'task') {
      await processLedgerAction(supabase, correlationId, ledgerAction, escrowRow, eventId, transactionId, reference);
    }

    // On failure/cancel, clear accepted bid and reject it
    if (mappedTask === 'cancelled') {
      const { error: clearErr } = await supabase
        .from('tasks')
        .update({ accepted_bid_id: null })
        .eq('id', escrowRow.ref_id);
      if (clearErr) console.error(`[${correlationId}] DB update error (clear accepted bid):`, clearErr);

      const { error: rejectErr } = await supabase
        .from('bids')
        .update({ status: 'rejected' })
        .eq('task_id', escrowRow.ref_id)
        .eq('status', 'accepted');
      if (rejectErr) console.error(`[${correlationId}] DB update error (reject bid):`, rejectErr);
    }

    // Mark inbox as processed
    await markInboxProcessed(supabase, eventId);

    console.log(`[${correlationId}] Webhook processed successfully`);
    return json({ success: true });
  } catch (err) {
    console.error(`Webhook error:`, err);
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

async function markInboxProcessed(supabase: any, eventId: string) {
  await supabase
    .from('webhook_inbox')
    .update({ status: 'processed', processed_at: new Date().toISOString() })
    .eq('provider', 'TRADESAFE')
    .eq('event_id', eventId);
}

async function markInboxFailed(supabase: any, eventId: string, errorMessage: string) {
  await supabase
    .from('webhook_inbox')
    .update({ status: 'failed', error_message: errorMessage, processed_at: new Date().toISOString() })
    .eq('provider', 'TRADESAFE')
    .eq('event_id', eventId);
}

async function processLedgerAction(
  supabase: any,
  correlationId: string,
  action: 'funded' | 'released' | 'refunded' | 'hold' | 'release_hold',
  escrowRow: { id: string; ref_id: string; amount: number; payee_id: string; payer_id: string; platform_fee_percent?: number },
  eventId: string,
  transactionId: string | null,
  reference: string | null
) {
  try {
    const { data: task, error: taskFetchErr } = await supabase
      .from('tasks')
      .select('id, client_id, accepted_bid_id')
      .eq('id', escrowRow.ref_id)
      .single();

    if (taskFetchErr || !task) {
      console.error(`[${correlationId}] Error fetching task for ledger:`, taskFetchErr);
      return;
    }

    // Get bid and tasker info
    const { data: bid, error: bidErr } = await supabase
      .from('bids')
      .select('tasker_id, amount')
      .eq('id', task.accepted_bid_id)
      .maybeSingle();

    if (bidErr) {
      console.error(`[${correlationId}] Error fetching bid:`, bidErr);
    }

    const grossAmount = Number(escrowRow.amount);
    const taskerId = bid?.tasker_id ?? escrowRow.payee_id;
    const clientId = task.client_id ?? escrowRow.payer_id;
    
    // Calculate platform fee and net amount
    const platformFeePercent = escrowRow.platform_fee_percent ?? 14;
    const platformFee = grossAmount * (platformFeePercent / 100);
    const netAmount = grossAmount - platformFee;
    
    console.log(`[${correlationId}] Payment calculation: gross=${grossAmount}, fee=${platformFee} (${platformFeePercent}%), net=${netAmount}`);

    switch (action) {
      case 'funded':
      case 'hold':
        // Escrow funded - create HOLD entry on TASKER's wallet (their pending earnings)
        // Use NET amount since that's what they'll actually receive
        await createLedgerEntry(supabase, correlationId, {
          userId: taskerId,
          type: 'hold',
          amount: netAmount,
          direction: 'IN',
          refType: 'escrow',
          refId: escrowRow.id,
          externalProvider: 'TRADESAFE',
          externalEventId: `${eventId}-hold`,
          externalReference: transactionId ?? reference ?? undefined,
          meta: { 
            task_id: task.id, 
            escrow_id: escrowRow.id, 
            correlation_id: correlationId, 
            pending_earnings: true,
            gross_amount: grossAmount,
            platform_fee: platformFee,
            net_amount: netAmount
          }
        });
        break;

      case 'released':
        // Task completed - release tasker's held earnings to available balance
        // First, release the hold (move from held to available) - use NET since that's what was held
        await createLedgerEntry(supabase, correlationId, {
          userId: taskerId,
          type: 'release_hold',
          amount: netAmount,
          direction: 'OUT',
          refType: 'escrow',
          refId: escrowRow.id,
          externalProvider: 'TRADESAFE',
          externalEventId: `${eventId}-release-hold`,
          externalReference: transactionId ?? reference ?? undefined,
          meta: { 
            task_id: task.id, 
            escrow_id: escrowRow.id, 
            correlation_id: correlationId,
            gross_amount: grossAmount,
            platform_fee: platformFee,
            net_amount: netAmount
          }
        });
        
        // Then credit the tasker's available balance (NET amount)
        await createLedgerEntry(supabase, correlationId, {
          userId: taskerId,
          type: 'release',
          amount: netAmount,
          direction: 'IN',
          refType: 'task',
          refId: task.id,
          externalProvider: 'TRADESAFE',
          externalEventId: `${eventId}-release`,
          externalReference: transactionId ?? reference ?? undefined,
          meta: { 
            task_id: task.id, 
            escrow_id: escrowRow.id, 
            correlation_id: correlationId,
            gross_amount: grossAmount,
            platform_fee: platformFee,
            net_amount: netAmount
          }
        });
        
        // Record platform fee for audit trail
        if (platformFee > 0) {
          await createLedgerEntry(supabase, correlationId, {
            userId: taskerId,
            type: 'fee',
            amount: platformFee,
            direction: 'OUT',
            refType: 'task',
            refId: task.id,
            externalProvider: 'TRADESAFE',
            externalEventId: `${eventId}-fee`,
            externalReference: transactionId ?? reference ?? undefined,
            meta: { 
              task_id: task.id, 
              escrow_id: escrowRow.id, 
              correlation_id: correlationId,
              fee_type: 'platform_fee',
              gross_amount: grossAmount
            }
          });
        }
        break;

      case 'refunded':
      case 'release_hold':
        // Refund/cancel - remove tasker's pending earnings (they won't receive it)
        // Use NET since that's what was held
        await createLedgerEntry(supabase, correlationId, {
          userId: taskerId,
          type: 'release_hold',
          amount: netAmount,
          direction: 'OUT',
          refType: 'escrow',
          refId: escrowRow.id,
          externalProvider: 'TRADESAFE',
          externalEventId: `${eventId}-cancel-hold`,
          externalReference: transactionId ?? reference ?? undefined,
          meta: { 
            task_id: task.id, 
            escrow_id: escrowRow.id, 
            correlation_id: correlationId, 
            cancelled: true,
            gross_amount: grossAmount,
            platform_fee: platformFee,
            net_amount: netAmount
          }
        });
        break;
    }
  } catch (ledgerError) {
    console.error(`[${correlationId}] Exception creating ledger entry:`, ledgerError);
  }
}

async function createLedgerEntry(
  supabase: any,
  correlationId: string,
  params: {
    userId: string;
    type: string;
    amount: number;
    direction: 'IN' | 'OUT';
    refType?: string;
    refId?: string;
    externalProvider?: string;
    externalEventId?: string;
    externalReference?: string;
    meta?: Record<string, any>;
  }
) {
  // Get user's wallet
  const { data: wallet, error: walletErr } = await supabase
    .from('wallets')
    .select('id')
    .eq('user_id', params.userId)
    .single();

  if (walletErr || !wallet) {
    console.error(`[${correlationId}] Wallet not found for user ${params.userId}:`, walletErr);
    return;
  }

  // Use the DB function for atomic insert + balance recalculation
  const { data: ledgerId, error: ledgerErr } = await supabase
    .rpc('insert_ledger_entry', {
      p_wallet_id: wallet.id,
      p_type: params.type,
      p_amount: params.amount,
      p_direction: params.direction,
      p_ref_type: params.refType ?? null,
      p_ref_id: params.refId ?? null,
      p_external_provider: params.externalProvider ?? null,
      p_external_event_id: params.externalEventId ?? null,
      p_external_reference: params.externalReference ?? null,
      p_meta: params.meta ?? {},
      p_occurred_at: new Date().toISOString()
    });

  if (ledgerErr) {
    // Check if it's a duplicate (which is fine - idempotent)
    if (ledgerErr.code === '23505' || ledgerErr.message?.includes('duplicate')) {
      console.log(`[${correlationId}] Duplicate ledger entry skipped: ${params.externalEventId}`);
      return;
    }
    console.error(`[${correlationId}] Error creating ledger entry:`, ledgerErr);
    return;
  }

  if (ledgerId) {
    console.log(`[${correlationId}] Ledger entry created: ${params.type} ${params.amount} for user ${params.userId}`);
  } else {
    console.log(`[${correlationId}] Ledger entry skipped (duplicate): ${params.externalEventId}`);
  }
}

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
function mapToLocalStatus(
  event: string | null,
  state: string | null,
  allocationState: string | null,
  balance: number | null
): {
  escrowStatus: 'pending_deposit' | 'escrow_funded' | 'in_progress' | 'releasable' | 'released' | 'failed' | 'refunded' | 'disputed' | null;
  taskStatus: 'assigned_not_funded' | 'assigned_funded' | 'in_progress' | 'awaiting_review' | 'completed' | 'cancelled' | 'disputed' | null;
  ledgerAction: 'funded' | 'released' | 'refunded' | 'hold' | 'release_hold' | null;
} {
  let escrowStatus: 'pending_deposit' | 'escrow_funded' | 'in_progress' | 'releasable' | 'released' | 'failed' | 'refunded' | 'disputed' | null = null;
  let taskStatus: 'assigned_not_funded' | 'assigned_funded' | 'in_progress' | 'awaiting_review' | 'completed' | 'cancelled' | 'disputed' | null = null;
  let ledgerAction: 'funded' | 'released' | 'refunded' | 'hold' | 'release_hold' | null = null;

  // Handle event-based webhooks first
  switch ((event || '').toLowerCase()) {
    case 'transaction.funded':
    case 'transaction.deposit_completed':
      // Funds received - task is now funded and ready to start
      escrowStatus = 'escrow_funded';
      taskStatus = 'assigned_funded';
      ledgerAction = 'funded';
      return { escrowStatus, taskStatus, ledgerAction };
    case 'transaction.completed':
      escrowStatus = 'released';
      taskStatus = 'completed';
      ledgerAction = 'released';
      return { escrowStatus, taskStatus, ledgerAction };
    case 'transaction.refunded':
      escrowStatus = 'refunded';
      taskStatus = 'cancelled';
      ledgerAction = 'refunded';
      return { escrowStatus, taskStatus, ledgerAction };
    case 'transaction.failed':
    case 'transaction.cancelled':
      escrowStatus = 'failed';
      taskStatus = 'cancelled';
      ledgerAction = 'release_hold';
      return { escrowStatus, taskStatus, ledgerAction };
    default:
      break;
  }

  // Handle state-based webhooks (FUNDS_RELEASED, etc.)
  if (state === 'FUNDS_RELEASED' || state === 'RELEASED' || state === 'COMPLETED') {
    return { escrowStatus: 'released', taskStatus: 'completed', ledgerAction: 'released' };
  }

  if (state === 'REFUNDED') {
    return { escrowStatus: 'refunded', taskStatus: 'cancelled', ledgerAction: 'refunded' };
  }

  if (state === 'DISPUTED') {
    return { escrowStatus: 'disputed', taskStatus: 'disputed', ledgerAction: null };
  }

  // Handle allocation state (delivery tracking)
  switch (allocationState || '') {
    case 'INITIATED':
    case 'IN_PROGRESS':
      // Delivery has started - escrow is in_progress, task is in_progress
      return { escrowStatus: 'in_progress', taskStatus: 'in_progress', ledgerAction: null };
    case 'DELIVERED':
      // Check if funds are already released
      if (state === 'FUNDS_RELEASED' || state === 'RELEASED' || state === 'COMPLETED' || balance === 0) {
        return { escrowStatus: 'released', taskStatus: 'completed', ledgerAction: 'released' };
      }
      // Delivered but not yet released - internal state (awaiting client review)
      return { escrowStatus: 'releasable', taskStatus: 'awaiting_review', ledgerAction: null };
    case 'ACCEPTED':
      return { escrowStatus: 'released', taskStatus: 'completed', ledgerAction: 'released' };
  }

  // Fallback: Check if balance indicates funded
  if (typeof balance === 'number' && balance > 0) {
    return { escrowStatus: 'escrow_funded', taskStatus: 'assigned_funded', ledgerAction: 'funded' };
  }

  // Handle remaining transaction states
  switch (state || '') {
    case 'FUNDED':
    case 'FUNDS_RECEIVED':
    case 'FUNDS_DEPOSITED':
    case 'DEPOSIT_COMPLETED':
      escrowStatus = 'escrow_funded';
      taskStatus = 'assigned_funded';
      ledgerAction = 'funded';
      break;
    case 'COMPLETED':
    case 'RELEASED':
      escrowStatus = 'released';
      taskStatus = 'completed';
      ledgerAction = 'released';
      break;
    case 'REFUNDED':
      escrowStatus = 'refunded';
      taskStatus = 'cancelled';
      ledgerAction = 'refunded';
      break;
    case 'FAILED':
    case 'CANCELLED':
    case 'CANCELED':
      escrowStatus = 'failed';
      taskStatus = 'cancelled';
      ledgerAction = 'release_hold';
      break;
    case 'CREATED':
    case 'AWAITING_FUNDS':
    default:
      escrowStatus = 'pending_deposit';
      taskStatus = null; // Don't change task status for pending_deposit
      break;
  }
  return { escrowStatus, taskStatus, ledgerAction };
}
