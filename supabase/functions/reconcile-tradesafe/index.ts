import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.58.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
};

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

interface ReconciliationResult {
  reconciled: number;
  discrepancies: Discrepancy[];
  errors: string[];
  startedAt: string;
  completedAt: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const startedAt = new Date().toISOString();
  const result: ReconciliationResult = {
    reconciled: 0,
    discrepancies: [],
    errors: [],
    startedAt,
    completedAt: ''
  };

  try {
    // Use service role for full access
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Parse optional filters from request
    let filters: { userId?: string; limit?: number } = {};
    try {
      if (req.method === 'POST') {
        const body = await req.json();
        filters = body || {};
      }
    } catch {
      // No body or invalid JSON, use defaults
    }

    console.log('Starting TradeSafe reconciliation...', filters);

    // Get all wallets with TradeSafe tokens
    let query = supabase
      .from('profiles')
      .select('user_id, tradesafe_token_id')
      .not('tradesafe_token_id', 'is', null);

    if (filters.userId) {
      query = query.eq('user_id', filters.userId);
    }

    const { data: profiles, error: profilesError } = await query.limit(filters.limit || 100);

    if (profilesError) {
      throw new Error(`Failed to fetch profiles: ${profilesError.message}`);
    }

    console.log(`Found ${profiles?.length || 0} profiles with TradeSafe tokens`);

    // Get TradeSafe access token
    const accessToken = await getTradeSafeAccessToken();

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

        // Get TradeSafe token balance
        const tokenData = await fetchTradeSafeToken(profile.tradesafe_token_id, accessToken);

        if (!tokenData) {
          result.discrepancies.push({
            userId: profile.user_id,
            walletId: wallet.id,
            tokenId: profile.tradesafe_token_id,
            localBalance: wallet.balance,
            localHeldBalance: wallet.held_balance || 0,
            tradeSafeBalance: 0,
            difference: wallet.balance + (wallet.held_balance || 0),
            type: 'token_not_found',
            details: 'TradeSafe token not found or inaccessible'
          });
          continue;
        }

        const localTotal = Number(wallet.balance) + Number(wallet.held_balance || 0);
        const tradeSafeBalance = Number(tokenData.balance || 0);
        const difference = Math.abs(localTotal - tradeSafeBalance);

        // Allow for small rounding differences (1 cent)
        if (difference > 0.01) {
          result.discrepancies.push({
            userId: profile.user_id,
            walletId: wallet.id,
            tokenId: profile.tradesafe_token_id,
            localBalance: wallet.balance,
            localHeldBalance: wallet.held_balance || 0,
            tradeSafeBalance,
            difference,
            type: 'balance_mismatch',
            details: `Local total: ${localTotal.toFixed(2)}, TradeSafe: ${tradeSafeBalance.toFixed(2)}`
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

    result.completedAt = new Date().toISOString();

    // Log summary
    console.log('Reconciliation complete:', {
      reconciled: result.reconciled,
      discrepancies: result.discrepancies.length,
      errors: result.errors.length
    });

    // Log detailed discrepancies
    if (result.discrepancies.length > 0) {
      console.warn('DISCREPANCIES FOUND:', JSON.stringify(result.discrepancies, null, 2));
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

    return new Response(JSON.stringify(result), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

async function getTradeSafeAccessToken(): Promise<string> {
  const isProduction = (Deno.env.get('TRADESAFE_ENVIRONMENT') || 'production') === 'production';
  const authEndpoint = isProduction
    ? 'https://auth.tradesafe.co.za/oauth/token'
    : 'https://auth.tradesafe.dev/oauth/token';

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
    throw new Error('Failed to get TradeSafe access token');
  }

  const data = await resp.json();
  return data.access_token;
}

async function fetchTradeSafeToken(tokenId: string, accessToken: string): Promise<{ balance: number } | null> {
  const isProduction = (Deno.env.get('TRADESAFE_ENVIRONMENT') || 'production') === 'production';
  const graphqlEndpoint = isProduction
    ? 'https://api.tradesafe.co.za/graphql'
    : 'https://api-developer.tradesafe.dev/graphql';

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
      console.error('TradeSafe API error:', await response.text());
      return null;
    }

    const result = await response.json();

    if (result.errors?.length) {
      console.error('TradeSafe GraphQL errors:', result.errors);
      return null;
    }

    return result.data?.token || null;
  } catch (error) {
    console.error('Error fetching TradeSafe token:', error);
    return null;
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
    const isProduction = (Deno.env.get('TRADESAFE_ENVIRONMENT') || 'production') === 'production';
    const graphqlEndpoint = isProduction
      ? 'https://api.tradesafe.co.za/graphql'
      : 'https://api-developer.tradesafe.dev/graphql';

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
    const localRefs = new Set(localEntries?.map((e: any) => e.external_reference).filter(Boolean));
    const tradeSafeRefs = new Set(tradeSafeEntries.map((e: any) => e.reference).filter(Boolean));

    // Find transactions in TradeSafe but not in local ledger
    const missingLocally = tradeSafeEntries.filter((e: any) => 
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
