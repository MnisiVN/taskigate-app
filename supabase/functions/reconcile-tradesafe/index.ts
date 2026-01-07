import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.58.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
};

function getTradeSafeGraphqlEndpoint(): string {
  const isProduction = (Deno.env.get('TRADESAFE_ENVIRONMENT') || 'production') === 'production';
  return isProduction 
    ? 'https://api.tradesafe.co.za/graphql' 
    : 'https://api-developer.tradesafe.dev/graphql';
}

interface Discrepancy {
  userId: string;
  walletId: string;
  tokenId: string;
  localBalance: number;
  localHeldBalance: number;
  tradeSafeBalance: number;
  difference: number;
  type: 'balance_mismatch' | 'token_not_found' | 'missing_transactions';
  details?: string;
}

interface EscrowDiscrepancy {
  escrowId: string;
  taskId: string;
  taskTitle?: string;
  providerRef: string;
  localStatus: string;
  tradeSafeState: string;
  expectedStatus: string;
  type: 'escrow_status_mismatch' | 'escrow_pending_but_funded' | 'escrow_not_found';
  clientId?: string;
  taskerId?: string;
  amount?: number;
}

interface AmendmentDiscrepancy {
  amendmentId: string;
  taskId: string;
  taskTitle?: string;
  tradesafeAmendmentId: string | null;
  localStatus: string;
  tradeSafeState: string | null;
  localProposedRefund?: number | null;
  tradeSafeValue?: number | null;
  type: 'amendment_status_mismatch' | 'amendment_value_mismatch' | 'amendment_not_found' | 'tradesafe_id_missing';
  issueType?: string | null;
  marketplaceDecision?: string | null;
}

// Map TradeSafe amendment states to local statuses
const TRADESAFE_AMENDMENT_STATE_TO_LOCAL: Record<string, string> = {
  'PENDING': 'pending',
  'ACCEPTED': 'resolved',
  'CANCELLED': 'cancelled',
  'REJECTED': 'rejected',
  'DECLINED': 'rejected',
};

interface ReconciliationResult {
  reconciled: number;
  discrepancies: Discrepancy[];
  escrowDiscrepancies: EscrowDiscrepancy[];
  escrowsReconciled: number;
  escrowsChecked: number;
  amendmentsChecked: number;
  amendmentsReconciled: number;
  amendmentDiscrepancies: AmendmentDiscrepancy[];
  errors: string[];
  startedAt: string;
  completedAt: string;
  runId?: string | null;
}

// Map TradeSafe transaction states to our escrow statuses
// TradeSafe lifecycle: CREATED -> AWAITING_FUNDS -> FUNDS_RECEIVED/DEPOSITED -> INITIATED -> IN_PROGRESS -> DELIVERED -> FUNDS_RELEASED/COMPLETED
const TRADESAFE_STATE_TO_ESCROW_STATUS: Record<string, string> = {
  'CREATED': 'pending_deposit',
  'AWAITING_FUNDS': 'pending_deposit',
  'FUNDS_RECEIVED': 'escrow_funded',
  'FUNDS_DEPOSITED': 'escrow_funded',
  'INITIATED': 'in_progress',       // INITIATED = delivery started (funds already received)
  'IN_PROGRESS': 'in_progress',
  'DELIVERED': 'releasable',
  'FUNDS_RELEASED': 'released',
  'COMPLETED': 'released',
  'CANCELLED': 'refunded',
  'REFUNDED': 'refunded',
  'DISPUTED': 'disputed',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const startedAt = new Date().toISOString();
  const result: ReconciliationResult = {
    reconciled: 0,
    discrepancies: [],
    escrowDiscrepancies: [],
    escrowsReconciled: 0,
    escrowsChecked: 0,
    amendmentsChecked: 0,
    amendmentsReconciled: 0,
    amendmentDiscrepancies: [],
    errors: [],
    startedAt,
    completedAt: ''
  };

  // Use service role for full access
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  );

  // Parse optional filters from request
  let filters: { userId?: string; limit?: number; source?: string; skipWallets?: boolean; skipEscrows?: boolean; skipAmendments?: boolean } = {};
  let triggeredBy: string | null = null;
  
  try {
    if (req.method === 'POST') {
      const body = await req.json();
      filters = body || {};
    }
  } catch {
    // No body or invalid JSON, use defaults
  }

  // Get triggering user from auth header if manual
  const authHeader = req.headers.get('Authorization');
  if (authHeader && filters.source === 'manual') {
    try {
      const token = authHeader.replace('Bearer ', '');
      const { data: { user } } = await supabase.auth.getUser(token);
      triggeredBy = user?.id || null;
    } catch {
      // Ignore auth errors
    }
  }

  const source = filters.source || 'manual';
  let runId: string | null = null;

  try {
    console.log('Starting TradeSafe reconciliation...', { ...filters, source });

    // Create a run record
    const { data: runData, error: runError } = await supabase
      .from('reconciliation_runs')
      .insert({
        source,
        triggered_by: triggeredBy,
        started_at: startedAt,
        status: 'running',
        filters: filters.userId || filters.limit ? { userId: filters.userId, limit: filters.limit } : null
      })
      .select('id')
      .single();

    if (runError) {
      console.error('Failed to create run record:', runError);
    } else {
      runId = runData.id;
      result.runId = runId;
      console.log('Created reconciliation run:', runId);
    }

    // Get TradeSafe access token
    const accessToken = await getTradeSafeAccessToken();

    // ==================== WALLET RECONCILIATION ====================
    if (!filters.skipWallets) {
      console.log('Starting wallet reconciliation...');
      
      // Get all wallets with TradeSafe tokens
      let query = supabase
        .from('profiles')
        .select('user_id, tradesafe_token_id, first_name, last_name')
        .not('tradesafe_token_id', 'is', null);

      if (filters.userId) {
        query = query.eq('user_id', filters.userId);
      }

      const { data: profiles, error: profilesError } = await query.limit(filters.limit || 100);

      if (profilesError) {
        throw new Error(`Failed to fetch profiles: ${profilesError.message}`);
      }

      console.log(`Found ${profiles?.length || 0} profiles with TradeSafe tokens`);

      // Process each profile
      for (const profile of profiles || []) {
        try {
          // Get local wallet data
          const { data: wallet, error: walletError } = await supabase
            .from('wallets')
            .select('id, balance, held_balance')
            .eq('user_id', profile.user_id)
            .single();

          if (walletError || !wallet) {
            result.errors.push(`Wallet not found for user ${profile.user_id}`);
            continue;
          }

          // Get TradeSafe token balance with better error handling
          const tokenResult = await fetchTradeSafeToken(profile.tradesafe_token_id, accessToken);

          if (tokenResult.error) {
            // Check if it's a real "not found" vs API error
            if (tokenResult.error === 'not_found') {
              result.discrepancies.push({
                userId: profile.user_id,
                walletId: wallet.id,
                tokenId: profile.tradesafe_token_id,
                localBalance: wallet.balance,
                localHeldBalance: wallet.held_balance || 0,
                tradeSafeBalance: 0,
                difference: wallet.balance,  // Only available balance matters for TradeSafe comparison
                type: 'token_not_found',
                details: `Token ${profile.tradesafe_token_id} not found in TradeSafe. User: ${profile.first_name || ''} ${profile.last_name || ''}`
              });
            } else {
              // API error - log but don't mark as discrepancy
              result.errors.push(`API error for user ${profile.user_id}: ${tokenResult.error}`);
            }
            continue;
          }

          const tokenData = tokenResult.data;
          // Compare local AVAILABLE balance with TradeSafe balance
          // held_balance is pending earnings from escrows (calculated locally), not in TradeSafe wallet yet
          const localAvailable = Number(wallet.balance);
          const localHeld = Number(wallet.held_balance || 0);
          const tradeSafeBalance = Number(tokenData?.balance || 0);
          const difference = Math.abs(localAvailable - tradeSafeBalance);

          // Allow for small rounding differences (1 cent)
          if (difference > 0.01) {
            result.discrepancies.push({
              userId: profile.user_id,
              walletId: wallet.id,
              tokenId: profile.tradesafe_token_id,
              localBalance: localAvailable,
              localHeldBalance: localHeld,
              tradeSafeBalance,
              difference,
              type: 'balance_mismatch',
              details: `Local available: ${localAvailable.toFixed(2)}, Local held: ${localHeld.toFixed(2)}, TradeSafe: ${tradeSafeBalance.toFixed(2)}`
            });

            // Optionally fetch and compare recent transactions
            await compareRecentTransactions(
              supabase,
              wallet.id,
              profile.tradesafe_token_id,
              accessToken,
              result
            );
          } else {
            result.reconciled++;
          }

        } catch (profileError) {
          const errorMsg = profileError instanceof Error ? profileError.message : 'Unknown error';
          result.errors.push(`Error processing user ${profile.user_id}: ${errorMsg}`);
        }
      }
      
      console.log(`Wallet reconciliation complete: ${result.reconciled} matched, ${result.discrepancies.length} discrepancies`);
    }

    // ==================== ESCROW STATUS RECONCILIATION ====================
    if (!filters.skipEscrows) {
      console.log('Starting escrow status reconciliation...');
      
      // Get all escrows that are in transitional states and have a provider_ref
      const { data: escrows, error: escrowsError } = await supabase
        .from('escrows')
        .select(`
          id,
          ref_id,
          ref_type,
          payer_id,
          payee_id,
          amount,
          status,
          provider_ref
        `)
        .not('provider_ref', 'is', null)
        .in('status', ['pending_deposit', 'escrow_funded', 'started', 'releasable'])
        .limit(filters.limit || 100);

      if (escrowsError) {
        result.errors.push(`Failed to fetch escrows: ${escrowsError.message}`);
      } else {
        console.log(`Found ${escrows?.length || 0} escrows to check`);
        result.escrowsChecked = escrows?.length || 0;

        // Get task titles for context
        const taskIds = escrows?.filter(e => e.ref_type === 'task').map(e => e.ref_id) || [];
        const { data: tasks } = await supabase
          .from('tasks')
          .select('id, title')
          .in('id', taskIds);
        
        const taskMap = new Map(tasks?.map(t => [t.id, t.title]) || []);

        // Check each escrow against TradeSafe
        for (const escrow of escrows || []) {
          try {
            const transactionResult = await fetchTradeSafeTransaction(escrow.provider_ref, accessToken);

            if (transactionResult.error) {
              if (transactionResult.error === 'not_found') {
                result.escrowDiscrepancies.push({
                  escrowId: escrow.id,
                  taskId: escrow.ref_id,
                  taskTitle: taskMap.get(escrow.ref_id),
                  providerRef: escrow.provider_ref,
                  localStatus: escrow.status,
                  tradeSafeState: 'NOT_FOUND',
                  expectedStatus: escrow.status,
                  type: 'escrow_not_found',
                  clientId: escrow.payer_id,
                  taskerId: escrow.payee_id,
                  amount: escrow.amount
                });
              } else {
                result.errors.push(`API error for escrow ${escrow.id}: ${transactionResult.error}`);
              }
              continue;
            }

            const tradeSafeState = transactionResult.data?.state || 'UNKNOWN';
            const expectedStatus = TRADESAFE_STATE_TO_ESCROW_STATUS[tradeSafeState] || escrow.status;

            // Check for status mismatch
            if (expectedStatus !== escrow.status) {
              // Special case: pending_deposit locally but funded in TradeSafe
              const isPendingButFunded = 
                escrow.status === 'pending_deposit' && 
                ['escrow_funded', 'started', 'releasable', 'released'].includes(expectedStatus);

              result.escrowDiscrepancies.push({
                escrowId: escrow.id,
                taskId: escrow.ref_id,
                taskTitle: taskMap.get(escrow.ref_id),
                providerRef: escrow.provider_ref,
                localStatus: escrow.status,
                tradeSafeState,
                expectedStatus,
                type: isPendingButFunded ? 'escrow_pending_but_funded' : 'escrow_status_mismatch',
                clientId: escrow.payer_id,
                taskerId: escrow.payee_id,
                amount: escrow.amount
              });
            } else {
              result.escrowsReconciled++;
            }

          } catch (escrowError) {
            const errorMsg = escrowError instanceof Error ? escrowError.message : 'Unknown error';
            result.errors.push(`Error checking escrow ${escrow.id}: ${errorMsg}`);
          }
        }
        
        console.log(`Escrow reconciliation complete: ${result.escrowsReconciled} matched, ${result.escrowDiscrepancies.length} discrepancies`);
      }
    }

    // ==================== AMENDMENT RECONCILIATION ====================
    if (!filters.skipAmendments) {
      console.log('Starting amendment reconciliation...');
      
      // Get all amendments that have a tradesafe_amendment_id (resolved escalations)
      const { data: amendments, error: amendmentsError } = await supabase
        .from('amendments')
        .select(`
          id,
          task_id,
          status,
          proposed_refund,
          issue_type,
          marketplace_decision,
          tradesafe_amendment_id
        `)
        .not('tradesafe_amendment_id', 'is', null)
        .limit(filters.limit || 100);

      if (amendmentsError) {
        result.errors.push(`Failed to fetch amendments: ${amendmentsError.message}`);
      } else {
        console.log(`Found ${amendments?.length || 0} amendments with TradeSafe IDs to check`);
        
        // Also check for amendments that SHOULD have tradesafe_amendment_id but don't
        const { data: missingTsIdAmendments } = await supabase
          .from('amendments')
          .select(`id, task_id, status, issue_type, marketplace_decision`)
          .is('tradesafe_amendment_id', null)
          .eq('status', 'resolved')
          .in('marketplace_decision', ['discount', 'rework', 'extend_inspection'])
          .limit(filters.limit || 50);

        // Get task titles for context
        const allTaskIds = [
          ...(amendments?.map(a => a.task_id) || []),
          ...(missingTsIdAmendments?.map(a => a.task_id) || [])
        ];
        const { data: amendmentTasks } = await supabase
          .from('tasks')
          .select('id, title')
          .in('id', allTaskIds);
        
        const amendmentTaskMap = new Map(amendmentTasks?.map(t => [t.id, t.title]) || []);

        result.amendmentsChecked = (amendments?.length || 0) + (missingTsIdAmendments?.length || 0);

        // Check each amendment with TS ID against TradeSafe
        for (const amendment of amendments || []) {
          try {
            const amendmentResult = await fetchTradeSafeAmendment(amendment.tradesafe_amendment_id, accessToken);

            if (amendmentResult.error) {
              if (amendmentResult.error === 'not_found') {
                result.amendmentDiscrepancies.push({
                  amendmentId: amendment.id,
                  taskId: amendment.task_id,
                  taskTitle: amendmentTaskMap.get(amendment.task_id),
                  tradesafeAmendmentId: amendment.tradesafe_amendment_id,
                  localStatus: amendment.status,
                  tradeSafeState: 'NOT_FOUND',
                  localProposedRefund: amendment.proposed_refund,
                  type: 'amendment_not_found',
                  issueType: amendment.issue_type,
                  marketplaceDecision: amendment.marketplace_decision
                });
              } else {
                result.errors.push(`API error for amendment ${amendment.id}: ${amendmentResult.error}`);
              }
              continue;
            }

            const tsData = amendmentResult.data;
            const tradeSafeState = tsData?.state || 'UNKNOWN';
            const expectedLocalStatus = TRADESAFE_AMENDMENT_STATE_TO_LOCAL[tradeSafeState] || amendment.status;

            // Check for status mismatch
            const hasStatusMismatch = expectedLocalStatus !== amendment.status;
            
            // Check for value mismatch (only for discount amendments)
            const hasValueMismatch = amendment.marketplace_decision === 'discount' && 
              amendment.proposed_refund !== null && 
              tsData?.value !== null &&
              Math.abs((amendment.proposed_refund || 0) - (tsData?.value || 0)) > 0.01;

            if (hasStatusMismatch) {
              result.amendmentDiscrepancies.push({
                amendmentId: amendment.id,
                taskId: amendment.task_id,
                taskTitle: amendmentTaskMap.get(amendment.task_id),
                tradesafeAmendmentId: amendment.tradesafe_amendment_id,
                localStatus: amendment.status,
                tradeSafeState,
                localProposedRefund: amendment.proposed_refund,
                tradeSafeValue: tsData?.value,
                type: 'amendment_status_mismatch',
                issueType: amendment.issue_type,
                marketplaceDecision: amendment.marketplace_decision
              });
            } else if (hasValueMismatch) {
              result.amendmentDiscrepancies.push({
                amendmentId: amendment.id,
                taskId: amendment.task_id,
                taskTitle: amendmentTaskMap.get(amendment.task_id),
                tradesafeAmendmentId: amendment.tradesafe_amendment_id,
                localStatus: amendment.status,
                tradeSafeState,
                localProposedRefund: amendment.proposed_refund,
                tradeSafeValue: tsData?.value,
                type: 'amendment_value_mismatch',
                issueType: amendment.issue_type,
                marketplaceDecision: amendment.marketplace_decision
              });
            } else {
              result.amendmentsReconciled++;
            }

          } catch (amendmentError) {
            const errorMsg = amendmentError instanceof Error ? amendmentError.message : 'Unknown error';
            result.errors.push(`Error checking amendment ${amendment.id}: ${errorMsg}`);
          }
        }

        // Add discrepancies for amendments that should have TradeSafe IDs but don't
        for (const amendment of missingTsIdAmendments || []) {
          result.amendmentDiscrepancies.push({
            amendmentId: amendment.id,
            taskId: amendment.task_id,
            taskTitle: amendmentTaskMap.get(amendment.task_id),
            tradesafeAmendmentId: null,
            localStatus: amendment.status,
            tradeSafeState: null,
            type: 'tradesafe_id_missing',
            issueType: amendment.issue_type,
            marketplaceDecision: amendment.marketplace_decision
          });
        }
        
        console.log(`Amendment reconciliation complete: ${result.amendmentsReconciled} matched, ${result.amendmentDiscrepancies.length} discrepancies`);
      }
    }

    result.completedAt = new Date().toISOString();

    // Update the run record with results
    if (runId) {
      const { error: updateError } = await supabase
        .from('reconciliation_runs')
        .update({
          completed_at: result.completedAt,
          status: 'completed',
          reconciled: result.reconciled,
          discrepancies_count: result.discrepancies.length + result.escrowDiscrepancies.length + result.amendmentDiscrepancies.length,
          errors_count: result.errors.length,
          discrepancies: result.discrepancies,
          errors: result.errors,
          // Store all data in result_summary JSON field
          result_summary: {
            walletsReconciled: result.reconciled,
            walletDiscrepancies: result.discrepancies.length,
            escrowsChecked: result.escrowsChecked,
            escrowsReconciled: result.escrowsReconciled,
            escrowDiscrepancies: result.escrowDiscrepancies,
            amendmentsChecked: result.amendmentsChecked,
            amendmentsReconciled: result.amendmentsReconciled,
            amendmentDiscrepancies: result.amendmentDiscrepancies
          }
        })
        .eq('id', runId);

      if (updateError) {
        console.error('Failed to update run record:', updateError);
      }
    }

    // Log summary
    console.log('Reconciliation complete:', {
      runId,
      walletsReconciled: result.reconciled,
      walletDiscrepancies: result.discrepancies.length,
      escrowsChecked: result.escrowsChecked,
      escrowsReconciled: result.escrowsReconciled,
      escrowDiscrepancies: result.escrowDiscrepancies.length,
      amendmentsChecked: result.amendmentsChecked,
      amendmentsReconciled: result.amendmentsReconciled,
      amendmentDiscrepancies: result.amendmentDiscrepancies.length,
      errors: result.errors.length
    });

    // Log detailed discrepancies
    if (result.discrepancies.length > 0) {
      console.warn('WALLET DISCREPANCIES FOUND:', JSON.stringify(result.discrepancies, null, 2));
    }

    if (result.escrowDiscrepancies.length > 0) {
      console.warn('ESCROW DISCREPANCIES FOUND:', JSON.stringify(result.escrowDiscrepancies, null, 2));
    }

    if (result.amendmentDiscrepancies.length > 0) {
      console.warn('AMENDMENT DISCREPANCIES FOUND:', JSON.stringify(result.amendmentDiscrepancies, null, 2));
    }

    if (result.escrowDiscrepancies.length > 0) {
      console.warn('ESCROW DISCREPANCIES FOUND:', JSON.stringify(result.escrowDiscrepancies, null, 2));
    }

    if (result.errors.length > 0) {
      console.error('ERRORS:', result.errors);
    }

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : 'Unknown error';
    console.error('Reconciliation failed:', errorMsg);
    
    result.errors.push(errorMsg);
    result.completedAt = new Date().toISOString();

    // Update the run record as failed
    if (runId) {
      await supabase
        .from('reconciliation_runs')
        .update({
          completed_at: result.completedAt,
          status: 'failed',
          reconciled: result.reconciled,
          discrepancies_count: result.discrepancies.length + result.escrowDiscrepancies.length + result.amendmentDiscrepancies.length,
          errors_count: result.errors.length,
          discrepancies: result.discrepancies,
          errors: result.errors,
          result_summary: {
            walletsReconciled: result.reconciled,
            walletDiscrepancies: result.discrepancies.length,
            escrowsChecked: result.escrowsChecked,
            escrowsReconciled: result.escrowsReconciled,
            escrowDiscrepancies: result.escrowDiscrepancies,
            amendmentsChecked: result.amendmentsChecked,
            amendmentsReconciled: result.amendmentsReconciled,
            amendmentDiscrepancies: result.amendmentDiscrepancies
          }
        })
        .eq('id', runId);
    }

    return new Response(JSON.stringify(result), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

async function getTradeSafeAccessToken(): Promise<string> {
  // Always use production TradeSafe API
  const authEndpoint = 'https://auth.tradesafe.co.za/oauth/token';

  console.log('Fetching TradeSafe access token from:', authEndpoint);

  const resp = await fetch(authEndpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: JSON.stringify({
      grant_type: 'client_credentials',
      client_id: Deno.env.get('TRADESAFE_CLIENT_ID'),
      client_secret: Deno.env.get('TRADESAFE_CLIENT_SECRET'),
      scope: '*'
    })
  });

  if (!resp.ok) {
    const errorText = await resp.text();
    console.error('TradeSafe auth error:', errorText);
    throw new Error(`Failed to get TradeSafe access token: ${resp.status}`);
  }

  const data = await resp.json();
  return data.access_token;
}

interface TokenFetchResult {
  data?: { balance: number; name?: string };
  error?: string;
}

async function fetchTradeSafeToken(tokenId: string, accessToken: string): Promise<TokenFetchResult> {
  const graphqlEndpoint = getTradeSafeGraphqlEndpoint();

  const query = `
    query GetToken($id: ID!) {
      token(id: $id) {
        id
        balance
        name
      }
    }
  `;

  try {
    const response = await fetch(graphqlEndpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ query, variables: { id: tokenId } })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('TradeSafe API error:', response.status, errorText);
      // Return as API error, not token_not_found
      return { error: `API error ${response.status}: ${errorText.slice(0, 100)}` };
    }

    const result = await response.json();

    // Check for GraphQL errors
    if (result.errors?.length) {
      const errorMessages = result.errors.map((e: { message: string }) => e.message).join(', ');
      console.error('TradeSafe GraphQL errors for token', tokenId, ':', result.errors);
      
      // Check if it's specifically a "not found" type error
      const isNotFound = result.errors.some((e: { message: string }) => 
        e.message.toLowerCase().includes('not found') || 
        e.message.toLowerCase().includes('does not exist') ||
        e.message.toLowerCase().includes('invalid')
      );
      
      if (isNotFound) {
        return { error: 'not_found' };
      }
      
      return { error: `GraphQL error: ${errorMessages}` };
    }

    // Token data is null - token doesn't exist
    if (!result.data?.token) {
      console.log('Token not found in TradeSafe:', tokenId);
      return { error: 'not_found' };
    }

    return { data: result.data.token };
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error fetching TradeSafe token:', tokenId, errorMsg);
    return { error: `Network error: ${errorMsg}` };
  }
}

interface TransactionFetchResult {
  data?: { state: string; id: string; title?: string };
  error?: string;
}

async function fetchTradeSafeTransaction(transactionId: string, accessToken: string): Promise<TransactionFetchResult> {
  const graphqlEndpoint = getTradeSafeGraphqlEndpoint();

  const query = `
    query GetTransaction($id: ID!) {
      transaction(id: $id) {
        id
        title
        state
      }
    }
  `;

  try {
    const response = await fetch(graphqlEndpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ query, variables: { id: transactionId } })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('TradeSafe API error for transaction:', response.status, errorText);
      return { error: `API error ${response.status}: ${errorText.slice(0, 100)}` };
    }

    const result = await response.json();

    // Check for GraphQL errors
    if (result.errors?.length) {
      const errorMessages = result.errors.map((e: { message: string }) => e.message).join(', ');
      console.error('TradeSafe GraphQL errors for transaction', transactionId, ':', result.errors);
      
      const isNotFound = result.errors.some((e: { message: string }) => 
        e.message.toLowerCase().includes('not found') || 
        e.message.toLowerCase().includes('does not exist') ||
        e.message.toLowerCase().includes('invalid')
      );
      
      if (isNotFound) {
        return { error: 'not_found' };
      }
      
      return { error: `GraphQL error: ${errorMessages}` };
    }

    if (!result.data?.transaction) {
      console.log('Transaction not found in TradeSafe:', transactionId);
      return { error: 'not_found' };
    }

    return { data: result.data.transaction };
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error fetching TradeSafe transaction:', transactionId, errorMsg);
    return { error: `Network error: ${errorMsg}` };
  }
}

interface AmendmentFetchResult {
  data?: { state: string; id: string; value?: number; accepted?: boolean };
  error?: string;
}

async function fetchTradeSafeAmendment(amendmentId: string, accessToken: string): Promise<AmendmentFetchResult> {
  const graphqlEndpoint = getTradeSafeGraphqlEndpoint();

  const query = `
    query GetAmendment($id: ID!) {
      amendment(id: $id) {
        id
        state
        value
        accepted
      }
    }
  `;

  try {
    const response = await fetch(graphqlEndpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ query, variables: { id: amendmentId } })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('TradeSafe API error for amendment:', response.status, errorText);
      return { error: `API error ${response.status}: ${errorText.slice(0, 100)}` };
    }

    const result = await response.json();

    // Check for GraphQL errors
    if (result.errors?.length) {
      const errorMessages = result.errors.map((e: { message: string }) => e.message).join(', ');
      console.error('TradeSafe GraphQL errors for amendment', amendmentId, ':', result.errors);
      
      const isNotFound = result.errors.some((e: { message: string }) => 
        e.message.toLowerCase().includes('not found') || 
        e.message.toLowerCase().includes('does not exist') ||
        e.message.toLowerCase().includes('invalid')
      );
      
      if (isNotFound) {
        return { error: 'not_found' };
      }
      
      return { error: `GraphQL error: ${errorMessages}` };
    }

    if (!result.data?.amendment) {
      console.log('Amendment not found in TradeSafe:', amendmentId);
      return { error: 'not_found' };
    }

    return { data: result.data.amendment };
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error fetching TradeSafe amendment:', amendmentId, errorMsg);
    return { error: `Network error: ${errorMsg}` };
  }
}

async function compareRecentTransactions(
  supabase: any,
  walletId: string,
  tokenId: string,
  accessToken: string,
  result: ReconciliationResult
): Promise<void> {
  try {
    // Get local ledger entries from last 7 days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const { data: localEntries, error: ledgerError } = await supabase
      .from('wallet_ledger')
      .select('id, amount, type, direction, external_reference, occurred_at, status')
      .eq('wallet_id', walletId)
      .eq('external_provider', 'TRADESAFE')
      .gte('occurred_at', sevenDaysAgo.toISOString())
      .order('occurred_at', { ascending: false });

    if (ledgerError) {
      result.errors.push(`Failed to fetch ledger for wallet ${walletId}: ${ledgerError.message}`);
      return;
    }

    // Fetch TradeSafe statement
    const graphqlEndpoint = getTradeSafeGraphqlEndpoint();

    const query = `
      query GetTokenStatement($id: ID!, $first: Int) {
        tokenStatement(id: $id, first: $first) {
          data {
            type
            amount
            status
            reference
            createdAt
          }
        }
      }
    `;

    const response = await fetch(graphqlEndpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ query, variables: { id: tokenId, first: 50 } })
    });

    if (!response.ok) {
      result.errors.push(`Failed to fetch TradeSafe statement for token ${tokenId}`);
      return;
    }

    const statementResult = await response.json();
    const tradeSafeEntries = statementResult.data?.tokenStatement?.data || [];

    // Compare counts and look for missing transactions
    const localRefs = new Set(localEntries?.map((e: { external_reference: string }) => e.external_reference).filter(Boolean));
    const tradeSafeRefs = new Set(tradeSafeEntries.map((e: { reference: string }) => e.reference).filter(Boolean));

    // Find transactions in TradeSafe but not in local ledger
    const missingLocally = tradeSafeEntries.filter((e: { reference: string }) => 
      e.reference && !localRefs.has(e.reference)
    );

    if (missingLocally.length > 0) {
      console.warn(`Found ${missingLocally.length} TradeSafe transactions not in local ledger for wallet ${walletId}`);
      // Log first few missing for debugging
      console.warn('Missing transactions:', missingLocally.slice(0, 5));
    }

  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : 'Unknown error';
    result.errors.push(`Transaction comparison failed for wallet ${walletId}: ${errorMsg}`);
  }
}
