import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.58.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-tradesafe-signature, x-tradesafe-timestamp',
};

// HMAC-SHA256 signature verification helper
async function verifySignature(raw: string, signature: string | null, secret: string): Promise<boolean> {
  if (!signature) {
    console.error('Webhook: Missing signature header');
    return false;
  }
  
  // Use Web Crypto API for HMAC-SHA256
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  
  const signatureBuffer = await crypto.subtle.sign('HMAC', key, encoder.encode(raw));
  const expectedSignature = Array.from(new Uint8Array(signatureBuffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
  
  // Timing-safe comparison
  if (signature.length !== expectedSignature.length) {
    return false;
  }
  
  let result = 0;
  for (let i = 0; i < signature.length; i++) {
    result |= signature.charCodeAt(i) ^ expectedSignature.charCodeAt(i);
  }
  
  return result === 0;
}

// Validate timestamp to prevent replay attacks (reject if older than 5 minutes)
function validateTimestamp(timestamp: string | null): boolean {
  if (!timestamp) {
    console.warn('Webhook: Missing timestamp header - allowing for backward compatibility');
    return true; // Allow requests without timestamp for backward compatibility
  }
  
  const requestTime = parseInt(timestamp, 10);
  if (isNaN(requestTime)) {
    console.error('Webhook: Invalid timestamp format');
    return false;
  }
  
  const now = Math.floor(Date.now() / 1000);
  const maxAge = 5 * 60; // 5 minutes in seconds
  
  if (Math.abs(now - requestTime) > maxAge) {
    console.error('Webhook: Timestamp too old or in future', { requestTime, now, diff: now - requestTime });
    return false;
  }
  
  return true;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const correlationId = crypto.randomUUID();
  console.log(`[${correlationId}] Webhook request received`);

  try {
    // Read raw body for signature verification
    const raw = await req.text();
    
    // Get webhook secret from environment
    const webhookSecret = Deno.env.get('TRADESAFE_WEBHOOK_SECRET');
    
    if (!webhookSecret) {
      console.error(`[${correlationId}] TRADESAFE_WEBHOOK_SECRET not configured`);
      return json({ error: 'Webhook not configured' }, 500);
    }
    
    // Get signature and timestamp from headers
    const signature = req.headers.get('X-TradeSafe-Signature') || req.headers.get('x-tradesafe-signature');
    const timestamp = req.headers.get('X-TradeSafe-Timestamp') || req.headers.get('x-tradesafe-timestamp');
    
    // Validate timestamp first (prevents replay attacks)
    if (!validateTimestamp(timestamp)) {
      console.error(`[${correlationId}] Timestamp validation failed`);
      return json({ error: 'Invalid timestamp' }, 401);
    }
    
    // Verify signature (HMAC-SHA256)
    const isValidSignature = await verifySignature(raw, signature, webhookSecret);
    if (!isValidSignature) {
      console.error(`[${correlationId}] Signature verification failed`);
      return json({ error: 'Invalid signature' }, 401);
    }
    
    console.log(`[${correlationId}] Signature verified successfully`);
    
    let payload: any;
    try {
      payload = JSON.parse(raw || '{}');
    } catch {
      console.error(`[${correlationId}] Invalid JSON`);
      return json({ error: 'Invalid JSON' }, 400);
    }

    console.log(`[${correlationId}] TradeSafe webhook payload:`, JSON.stringify(payload, null, 2));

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
      console.error(`[${correlationId}] No transaction ID or reference in payload`);
      return json({ error: 'Missing transaction identifier' }, 400);
    }

    // ---- Map to local statuses --------------------------------------------
    const { escrowStatus: mappedEscrow, taskStatus: mappedTask } = mapToLocalStatus(event, state, allocationState, balance);
    console.log(`[${correlationId}] Status mapping`, { event, state, allocationState, balance, mappedEscrow, mappedTask });

    // ---- DB (use SERVICE ROLE for webhooks) --------------------------------
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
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
        console.error(`[${correlationId}] DB error (provider_ref lookup):`, error);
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
          .select('id, status, ref_type, ref_id')
          .eq('ref_type', ref_type)
          .eq('ref_id', ref_id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (error) {
          console.error(`[${correlationId}] DB error (reference lookup):`, error);
          return json({ error: 'DB error' }, 500);
        }
        if (escByRef) escrowRow = escByRef as any;
      }
    }

    if (!escrowRow) {
      console.warn(`[${correlationId}] Escrow not found`, { transactionId, reference, state, event });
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

      // On completion: record wallet ledger entries for earnings
      if (mappedTask === 'completed' && escrowRow.ref_type === 'task') {
        try {
          const { data: task, error: taskFetchErr } = await supabase
            .from('tasks')
            .select('id, client_id, accepted_bid_id')
            .eq('id', escrowRow.ref_id)
            .single();

          if (taskFetchErr || !task || !task.accepted_bid_id) {
            console.error(`[${correlationId}] Error fetching task for ledger:`, taskFetchErr);
          } else {
            const { data: bid, error: bidErr } = await supabase
              .from('bids')
              .select('tasker_id, amount')
              .eq('id', task.accepted_bid_id)
              .single();

            if (bidErr || !bid) {
              console.error(`[${correlationId}] Error fetching bid for ledger:`, bidErr);
            } else {
              const taskerId = bid.tasker_id;
              const amount = Number(bid.amount);

              const { data: taskerWallet, error: walletErr } = await supabase
                .from('wallets')
                .select('id')
                .eq('user_id', taskerId)
                .single();

              if (walletErr || !taskerWallet) {
                console.error(`[${correlationId}] Error fetching tasker wallet:`, walletErr);
              } else {
                const { error: ledgerErr } = await supabase
                  .from('wallet_ledger')
                  .insert({
                    wallet_id: taskerWallet.id,
                    type: 'release',
                    amount: amount,
                    ref_type: 'task',
                    ref_id: task.id,
                    meta: { task_id: task.id, escrow_id: escrowRow.id, correlation_id: correlationId }
                  });

                if (ledgerErr) {
                  console.error(`[${correlationId}] Error creating ledger entry:`, ledgerErr);
                } else {
                  console.log(`[${correlationId}] Wallet ledger entry created: ${amount} for tasker ${taskerId}`);
                }
              }
            }
          }
        } catch (ledgerError) {
          console.error(`[${correlationId}] Exception creating ledger entry:`, ledgerError);
        }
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
    }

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

/**
 * Map TradeSafe event / state / allocation state / balance to local escrow + task statuses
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
  let escrowStatus: 'pending_deposit' | 'escrow_funded' | 'released' | 'failed' | null = null;
  let taskStatus: 'assigned' | 'funded' | 'in_progress' | 'awaiting_review' | 'completed' | 'cancelled' | null = null;

  switch ((event || '').toLowerCase()) {
    case 'transaction.funded':
    case 'transaction.deposit_completed':
      escrowStatus = 'escrow_funded';
      taskStatus = null;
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
      break;
  }

  if (state === 'FUNDS_RELEASED' || state === 'RELEASED' || state === 'COMPLETED') {
    return { escrowStatus: 'released', taskStatus: 'completed' };
  }

  switch (allocationState || '') {
    case 'INITIATED':
      return { escrowStatus: 'escrow_funded', taskStatus: 'in_progress' };
    case 'DELIVERED':
      if (state === 'FUNDS_RELEASED' || state === 'RELEASED' || state === 'COMPLETED' || balance === 0) {
        return { escrowStatus: 'released', taskStatus: 'completed' };
      }
      return { escrowStatus: 'escrow_funded', taskStatus: 'awaiting_review' };
    case 'ACCEPTED':
      return { escrowStatus: 'released', taskStatus: 'completed' };
  }

  if (typeof balance === 'number' && balance > 0) {
    return { escrowStatus: 'escrow_funded', taskStatus: null };
  }

  switch (state || '') {
    case 'FUNDED':
    case 'FUNDS_RECEIVED':
    case 'DEPOSIT_COMPLETED':
      escrowStatus = 'escrow_funded';
      taskStatus = null;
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
    default:
      escrowStatus = 'pending_deposit';
      break;
  }
  return { escrowStatus, taskStatus };
}
