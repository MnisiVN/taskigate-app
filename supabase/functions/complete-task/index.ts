import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.58.0';
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Input validation schema
const completeTaskSchema = z.object({
  taskId: z.string().uuid('Invalid task ID format'),
});

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Create service client early for DB updates
    const serviceClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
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

    // Parse and validate input
    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return new Response(
        JSON.stringify({ error: 'Invalid JSON body' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const parseResult = completeTaskSchema.safeParse(rawBody);
    if (!parseResult.success) {
      const errorMessages = parseResult.error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ');
      console.error('Validation error:', errorMessages);
      return new Response(
        JSON.stringify({ error: `Validation failed: ${errorMessages}` }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { taskId } = parseResult.data;

    console.log(`Processing task completion for task ${taskId} by user ${user.id}`);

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

    // Verify user is the task owner
    if (task.client_id !== user.id) {
      return new Response(
        JSON.stringify({ error: 'Only the task owner can complete tasks' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // === IDEMPOTENCY: Check if task is already completed ===
    if (task.status === 'completed') {
      console.log(`Task ${taskId} is already completed, returning success`);
      return new Response(
        JSON.stringify({
          success: true,
          message: 'Task already completed',
          data: { taskId },
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify task is in awaiting_review status
    if (task.status !== 'awaiting_review') {
      return new Response(
        JSON.stringify({ error: 'Task must be awaiting completion confirmation' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get escrow details
    const { data: escrow, error: escrowError } = await supabaseClient
      .from('escrows')
      .select('*')
      .eq('ref_type', 'task')
      .eq('ref_id', taskId)
      .single();

    if (escrowError || !escrow) {
      console.error('Error fetching escrow:', escrowError);
      return new Response(
        JSON.stringify({ error: 'Escrow not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get tasker ID from accepted bid
    const { data: bid, error: bidError } = await supabaseClient
      .from('bids')
      .select('tasker_id')
      .eq('id', task.accepted_bid_id)
      .single();

    if (bidError || !bid) {
      console.error('Error fetching bid:', bidError);
      return new Response(
        JSON.stringify({ error: 'Bid not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const taskerId = bid.tasker_id;

    // Get platform fee percentage (default 14% if not set)
    const platformFeePercent = escrow.platform_fee_percent ?? 14;
    
    // The escrow.amount already reflects any discounts that were applied via amendments
    // So we just need to calculate platform fee from the current escrow amount
    const grossAmount = Number(escrow.amount);
    const platformFee = grossAmount * (platformFeePercent / 100);
    const taskerNetAmount = grossAmount - platformFee;
    
    console.log(`Payment calculation: gross=${grossAmount}, fee=${platformFee} (${platformFeePercent}%), net=${taskerNetAmount}`);

    // === IDEMPOTENCY: Check if escrow is already released ===
    if (escrow.status === 'released') {
      console.log(`Escrow for task ${taskId} is already released, updating task status and returning success`);
      // Ensure task is also marked completed
      await updateLocalDatabase(serviceClient, taskId, escrow.id, grossAmount, platformFee, taskerNetAmount, taskerId, task.client_id);
      return new Response(
        JSON.stringify({
          success: true,
          message: 'Payment already released',
          data: { taskId, escrowId: escrow.provider_ref },
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get TradeSafe access token and transaction/allocation info
    const accessToken = await getTradeSafeAccessToken();

    const txInfo = await getTransactionAllocationInfo(accessToken, escrow.provider_ref);
    if (!txInfo) {
      return new Response(
        JSON.stringify({ error: 'Failed to get transaction info from TradeSafe' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(
      `TradeSafe tx state: ${txInfo.transactionState}, allocation state: ${txInfo.allocationState}, allocation id: ${txInfo.allocationId}`
    );

    // === PRIMARY FIX: If TradeSafe already shows release, sync local DB immediately ===
    const releasedTxStates = ['FUNDS_RELEASED', 'RELEASED', 'COMPLETED'];
    const isReleasedOnTradeSafe =
      releasedTxStates.includes((txInfo.transactionState || '').toUpperCase()) ||
      (txInfo.allocationState || '').toUpperCase() === 'ACCEPTED';

    if (isReleasedOnTradeSafe) {
      console.log('TradeSafe indicates funds are released; syncing local DB now (no webhook dependency)');
      await updateLocalDatabase(serviceClient, taskId, escrow.id, grossAmount, platformFee, taskerNetAmount, taskerId, task.client_id);
      await triggerReferralReward(serviceClient, task.client_id);

      return new Response(
        JSON.stringify({
          success: true,
          message: 'Payment already released, local status synced',
          data: { taskId, escrowId: escrow.provider_ref },
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // If allocation hasn't started delivery yet, start it first
    if (txInfo.allocationState !== 'DELIVERY_STARTED' && txInfo.allocationState !== 'DELIVERED') {
      console.log(`Starting delivery first (current state: ${txInfo.allocationState})`);
      const startResult = await startDelivery(accessToken, txInfo.allocationId);
      if (!startResult.success) {
        console.error('Failed to start delivery:', startResult.error);
        // Don't fail - try to accept anyway in case the state just wasn't updated
      } else {
        console.log('Delivery started successfully');
      }
    }

    // Release funds via TradeSafe
    const releaseResult = await releaseFunds(accessToken, txInfo.allocationId);

    if (!releaseResult.success) {
      console.error('Failed to release funds:', releaseResult.error);

      // IMPORTANT: Sometimes the "Approve" action succeeded, but we didn't receive the webhook.
      // If TradeSafe indicates release (even after a mutation error), we sync local DB and return success.
      const recheckInfo = await getTransactionAllocationInfo(accessToken, escrow.provider_ref);
      if (recheckInfo) {
        const releasedTxStates = ['FUNDS_RELEASED', 'RELEASED', 'COMPLETED'];
        const isReleasedOnTradeSafe =
          releasedTxStates.includes((recheckInfo.transactionState || '').toUpperCase()) ||
          (recheckInfo.allocationState || '').toUpperCase() === 'ACCEPTED';

        if (isReleasedOnTradeSafe) {
          console.log(
            `TradeSafe indicates released after mutation error (tx=${recheckInfo.transactionState}, allocation=${recheckInfo.allocationState}). Syncing local DB.`
          );
          await updateLocalDatabase(serviceClient, taskId, escrow.id, grossAmount, platformFee, taskerNetAmount, taskerId, task.client_id);
          await triggerReferralReward(serviceClient, task.client_id);

          return new Response(
            JSON.stringify({
              success: true,
              message: 'Payment confirmed released, local status synced',
              data: { taskId, escrowId: escrow.provider_ref },
            }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
      }

      return new Response(
        JSON.stringify({ error: 'Failed to release funds', details: releaseResult.error }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Funds release initiated for escrow ${escrow.provider_ref}`);

    // === IMMEDIATELY UPDATE LOCAL DATABASE ===
    // Don't wait for webhook - update status right now
    await updateLocalDatabase(serviceClient, taskId, escrow.id, grossAmount, platformFee, taskerNetAmount, taskerId, task.client_id);
    console.log(`Local database updated: task ${taskId} marked as completed, escrow marked as released, wallet ledger updated`);

    // Trigger referral reward check for the task client
    await triggerReferralReward(serviceClient, task.client_id);

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Task completed and funds released successfully',
        data: { taskId, escrowId: escrow.provider_ref },
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in complete-task function:', error);
    const errorMessage = error instanceof Error ? error.message : 'Internal server error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

// Helper function to create wallet ledger entries
// deno-lint-ignore no-explicit-any
async function createLedgerEntry(
  serviceClient: any,
  params: {
    userId: string;
    type: string;
    amount: number;
    direction: 'IN' | 'OUT';
    refType?: string;
    refId?: string;
    externalProvider?: string;
    externalEventId?: string;
    meta?: Record<string, unknown>;
  }
): Promise<void> {
  // Get user's wallet
  const { data: wallet, error: walletErr } = await serviceClient
    .from('wallets')
    .select('id')
    .eq('user_id', params.userId)
    .single();

  if (walletErr || !wallet) {
    console.error(`Wallet not found for user ${params.userId}:`, walletErr);
    return;
  }

  // Use the DB function for atomic insert + balance recalculation
  const { error: ledgerErr } = await serviceClient
    .rpc('insert_ledger_entry', {
      p_wallet_id: wallet.id,
      p_type: params.type,
      p_amount: params.amount,
      p_direction: params.direction,
      p_ref_type: params.refType ?? null,
      p_ref_id: params.refId ?? null,
      p_external_provider: params.externalProvider ?? null,
      p_external_event_id: params.externalEventId ?? null,
      p_external_reference: null,
      p_meta: params.meta ?? {},
      p_occurred_at: new Date().toISOString()
    });

  if (ledgerErr) {
    // Skip duplicates (idempotency)
    if (ledgerErr.code === '23505' || ledgerErr.message?.includes('duplicate')) {
      console.log(`Duplicate ledger entry skipped: ${params.externalEventId}`);
      return;
    }
    console.error(`Error creating ledger entry:`, ledgerErr);
  } else {
    console.log(`Ledger entry created: ${params.type} ${params.direction} ${params.amount} for user ${params.userId}`);
  }
}

// Helper function to update local database immediately
// deno-lint-ignore no-explicit-any
async function updateLocalDatabase(
  serviceClient: any, 
  taskId: string,
  escrowId: string,
  grossAmount: number,
  platformFee: number,
  taskerNetAmount: number,
  taskerId: string,
  clientId: string
): Promise<void> {
  const now = new Date().toISOString();
  const eventIdBase = `complete-${taskId}-${Date.now()}`;
  
  // Update task status to completed
  const { error: taskUpdateError } = await serviceClient
    .from('tasks')
    .update({ 
      status: 'completed',
      updated_at: now
    })
    .eq('id', taskId);

  if (taskUpdateError) {
    console.error('Failed to update task status:', taskUpdateError);
  } else {
    console.log(`Task ${taskId} status updated to completed`);
  }

  // Update escrow status to released
  const { error: escrowUpdateError } = await serviceClient
    .from('escrows')
    .update({ 
      status: 'released',
      updated_at: now
    })
    .eq('ref_id', taskId)
    .eq('ref_type', 'task');

  if (escrowUpdateError) {
    console.error('Failed to update escrow status:', escrowUpdateError);
  } else {
    console.log(`Escrow for task ${taskId} status updated to released`);
  }

  // === CREATE WALLET LEDGER ENTRIES ===
  // 
  // Amounts:
  // - grossAmount: The escrow amount (already reflects any discounts)
  // - platformFee: Platform's cut (calculated as grossAmount * fee%)
  // - taskerNetAmount: What tasker actually receives (grossAmount - platformFee)
  
  // 1. Release hold on tasker's wallet (move from held to available)
  // Use NET amount - this must match the hold entry amount (which is NET)
  await createLedgerEntry(serviceClient, {
    userId: taskerId,
    type: 'release_hold',
    amount: taskerNetAmount, // NET amount to match hold entry
    direction: 'OUT',
    refType: 'escrow',
    refId: escrowId,
    externalProvider: 'COMPLETE_TASK',
    externalEventId: `${eventIdBase}-release-hold`,
    meta: { 
      task_id: taskId, 
      escrow_id: escrowId,
      gross_amount: grossAmount,
      platform_fee: platformFee,
      net_amount: taskerNetAmount
    }
  });

  // 2. Credit tasker's available balance (NET amount after platform fee)
  await createLedgerEntry(serviceClient, {
    userId: taskerId,
    type: 'release',
    amount: taskerNetAmount,
    direction: 'IN',
    refType: 'task',
    refId: taskId,
    externalProvider: 'COMPLETE_TASK',
    externalEventId: `${eventIdBase}-release`,
    meta: { 
      task_id: taskId, 
      escrow_id: escrowId, 
      gross_amount: grossAmount,
      platform_fee: platformFee,
      net_amount: taskerNetAmount
    }
  });

  // 3. Record platform fee as a fee entry (for audit trail)
  if (platformFee > 0) {
    await createLedgerEntry(serviceClient, {
      userId: taskerId,
      type: 'fee',
      amount: platformFee,
      direction: 'OUT',
      refType: 'task',
      refId: taskId,
      externalProvider: 'COMPLETE_TASK',
      externalEventId: `${eventIdBase}-fee`,
      meta: { 
        task_id: taskId, 
        escrow_id: escrowId, 
        fee_type: 'platform_fee',
        gross_amount: grossAmount
      }
    });
  }

  console.log(`Wallet ledger entries created for tasker ${taskerId}: gross=${grossAmount}, fee=${platformFee}, net=${taskerNetAmount}`);
}

// Helper function to trigger referral reward
// deno-lint-ignore no-explicit-any
async function triggerReferralReward(serviceClient: any, clientId: string): Promise<void> {
  try {
    await serviceClient.functions.invoke('process-referral-reward', {
      body: { userId: clientId }
    });
    console.log('Referral reward check triggered for user:', clientId);
  } catch (referralError) {
    // Don't fail the task completion if referral reward fails
    console.error('Referral reward check failed (non-blocking):', referralError);
  }
}

async function getTradeSafeAccessToken(): Promise<string> {
  const clientId = Deno.env.get('TRADESAFE_CLIENT_ID');
  const clientSecret = Deno.env.get('TRADESAFE_CLIENT_SECRET');
  const authEndpoint = 'https://auth.tradesafe.co.za/oauth/token';

  const response = await fetch(authEndpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      grant_type: 'client_credentials',
      client_id: clientId,
      client_secret: clientSecret,
    }),
  });

  if (!response.ok) {
    throw new Error(`Failed to get TradeSafe access token: ${response.statusText}`);
  }

  const data = await response.json();
  return data.access_token;
}

async function getTransactionAllocationInfo(
  accessToken: string,
  transactionId: string
): Promise<{ allocationId: string; allocationState: string; transactionState: string } | null> {
  try {
    const isProduction = (Deno.env.get('TRADESAFE_ENVIRONMENT') || 'production') === 'production';
    const graphqlEndpoint = isProduction
      ? 'https://api.tradesafe.co.za/graphql'
      : 'https://api-developer.tradesafe.dev/graphql';

    const graphqlQuery = {
      query: `
        query getTransaction($id: ID!) {
          transaction(id: $id) {
            id
            state
            allocations {
              id
              state
            }
          }
        }
      `,
      variables: {
        id: transactionId,
      },
    };

    const response = await fetch(graphqlEndpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(graphqlQuery),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('TradeSafe get transaction error:', errorText);
      return null;
    }

    const result = await response.json();

    if (result.errors) {
      console.error('GraphQL errors:', result.errors);
      return null;
    }

    const tx = result.data?.transaction;
    const allocations = tx?.allocations;
    if (!tx || !allocations || allocations.length === 0) {
      console.error('No transaction or allocations found for transaction');
      return null;
    }

    return {
      allocationId: allocations[0].id,
      allocationState: allocations[0].state,
      transactionState: tx.state,
    };
  } catch (error) {
    console.error('Error getting transaction/allocation info:', error);
    return null;
  }
}

async function startDelivery(accessToken: string, allocationId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const isProduction = (Deno.env.get('TRADESAFE_ENVIRONMENT') || 'production') === 'production';
    const graphqlEndpoint = isProduction 
      ? 'https://api.tradesafe.co.za/graphql' 
      : 'https://api-developer.tradesafe.dev/graphql';

    const graphqlQuery = {
      query: `
        mutation allocationStartDelivery($id: ID!) {
          allocationStartDelivery(id: $id) {
            id
            state
          }
        }
      `,
      variables: {
        id: allocationId
      }
    };

    const response = await fetch(graphqlEndpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(graphqlQuery)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('TradeSafe start delivery error:', errorText);
      return { success: false, error: errorText };
    }

    const result = await response.json();
    
    if (result.errors) {
      console.error('GraphQL errors:', result.errors);
      return { success: false, error: JSON.stringify(result.errors) };
    }

    console.log('Start delivery result:', result.data);
    return { success: true };
  } catch (error) {
    console.error('Error starting delivery:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
}

async function releaseFunds(accessToken: string, allocationId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const isProduction = (Deno.env.get('TRADESAFE_ENVIRONMENT') || 'production') === 'production';
    const graphqlEndpoint = isProduction 
      ? 'https://api.tradesafe.co.za/graphql' 
      : 'https://api-developer.tradesafe.dev/graphql';

    const graphqlQuery = {
      query: `
        mutation allocationAcceptDelivery($id: ID!) {
          allocationAcceptDelivery(id: $id) {
            id
            state
          }
        }
      `,
      variables: {
        id: allocationId
      }
    };

    const response = await fetch(graphqlEndpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(graphqlQuery)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('TradeSafe accept delivery error:', errorText);
      return { success: false, error: errorText };
    }

    const result = await response.json();
    
    if (result.errors) {
      console.error('GraphQL errors:', result.errors);
      return { success: false, error: JSON.stringify(result.errors) };
    }

    console.log('Allocation accept delivery result:', result.data);
    return { success: true };
  } catch (error) {
    console.error('Error accepting delivery:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
}
