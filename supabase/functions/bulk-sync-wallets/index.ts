import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// TradeSafe type to local ledger type mapping
const typeMapping: Record<string, { type: string; direction: string }> = {
  'DEPOSIT': { type: 'top_up', direction: 'IN' },
  'WITHDRAWAL': { type: 'withdrawal', direction: 'OUT' },
  'CREDIT': { type: 'top_up', direction: 'IN' },
  'DEBIT': { type: 'withdrawal', direction: 'OUT' },
  'TRANSACTION_DEPOSIT': { type: 'deposit', direction: 'OUT' },
  'TRANSACTION_PAYOUT': { type: 'release', direction: 'IN' },
  'REFUND': { type: 'refund', direction: 'IN' },
  'FEE': { type: 'fee', direction: 'OUT' },
};

interface SyncResult {
  userId: string;
  userName: string;
  balanceSynced: boolean;
  historySynced: boolean;
  previousBalance: number;
  newBalance: number;
  transactionsImported: number;
  error?: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Authenticate and verify admin
    const authHeader = req.headers.get('Authorization');
    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader?.replace('Bearer ', '') ?? ''
    );

    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if user is admin
    const { data: isAdmin } = await supabase.rpc('has_role', {
      _user_id: user.id,
      _role: 'admin'
    });

    if (!isAdmin) {
      return new Response(
        JSON.stringify({ error: 'Admin access required' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Parse options from body
    let syncBalance = true;
    let syncHistory = true;
    try {
      const body = await req.json();
      if (body.syncBalance !== undefined) syncBalance = body.syncBalance;
      if (body.syncHistory !== undefined) syncHistory = body.syncHistory;
    } catch {
      // Use defaults
    }

    console.log(`Starting bulk sync: balance=${syncBalance}, history=${syncHistory}`);

    // Get all profiles with TradeSafe tokens
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('user_id, first_name, last_name, tradesafe_token_id')
      .not('tradesafe_token_id', 'is', null);

    if (profilesError) {
      throw new Error(`Failed to fetch profiles: ${profilesError.message}`);
    }

    if (!profiles || profiles.length === 0) {
      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'No wallets with TradeSafe tokens found',
          results: [] 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Found ${profiles.length} profiles with TradeSafe tokens`);

    // Get access token once
    const accessToken = await getTradeSafeAccessToken();

    const results: SyncResult[] = [];

    for (const profile of profiles) {
      const userName = `${profile.first_name || ''} ${profile.last_name || ''}`.trim() || 'Unknown';
      
      try {
        // Get wallet
        const { data: wallet } = await supabase
          .from('wallets')
          .select('id, balance, held_balance, version')
          .eq('user_id', profile.user_id)
          .single();

        if (!wallet) {
          results.push({
            userId: profile.user_id,
            userName,
            balanceSynced: false,
            historySynced: false,
            previousBalance: 0,
            newBalance: 0,
            transactionsImported: 0,
            error: 'No wallet found'
          });
          continue;
        }

        const previousBalance = (wallet.balance || 0) + (wallet.held_balance || 0);
        let newBalance = previousBalance;
        let transactionsImported = 0;

        // Sync balance - only sync available balance, preserve held_balance
        if (syncBalance) {
          const tradeSafeBalance = await fetchTradeSafeBalance(profile.tradesafe_token_id, accessToken);
          const currentAvailable = wallet.balance || 0;
          const diff = tradeSafeBalance - currentAvailable;

          // Only create ledger entry if there's a significant difference
          if (Math.abs(diff) > 0.01) {
            const syncEntryType = diff > 0 ? 'credit' : 'debit';
            const syncDirection = diff > 0 ? 'IN' : 'OUT';

            await supabase.from('wallet_ledger').insert({
              wallet_id: wallet.id,
              type: syncEntryType,
              amount: Math.abs(diff),
              direction: syncDirection,
              status: 'posted',
              external_provider: 'tradesafe_sync',
              external_event_id: `bulk_sync_${Date.now()}_${wallet.id}`,
              meta: { 
                bulk_sync: true, 
                delta: diff,
                previous_balance: currentAvailable,
                tradesafe_balance: tradeSafeBalance
              }
            });
          }

          // Recalculate properly - this will set both balance AND held_balance correctly
          await supabase.rpc('recalculate_wallet_balance', { p_wallet_id: wallet.id });

          // Fetch updated values
          const { data: updated } = await supabase.from('wallets')
            .select('balance, held_balance')
            .eq('id', wallet.id)
            .single();

          newBalance = (updated?.balance || 0) + (updated?.held_balance || 0);
        }

        // Sync history
        if (syncHistory) {
          const imported = await syncWalletHistory(
            supabase,
            wallet.id,
            profile.tradesafe_token_id,
            accessToken,
            user.id
          );
          transactionsImported = imported;
        }

        results.push({
          userId: profile.user_id,
          userName,
          balanceSynced: syncBalance,
          historySynced: syncHistory,
          previousBalance,
          newBalance,
          transactionsImported
        });

        console.log(`Synced wallet for ${userName}: balance ${previousBalance} -> ${newBalance}, imported ${transactionsImported} transactions`);

      } catch (err: any) {
        console.error(`Failed to sync wallet for ${profile.user_id}:`, err);
        results.push({
          userId: profile.user_id,
          userName,
          balanceSynced: false,
          historySynced: false,
          previousBalance: 0,
          newBalance: 0,
          transactionsImported: 0,
          error: err.message
        });
      }
    }

    const successCount = results.filter(r => !r.error).length;
    const failCount = results.filter(r => r.error).length;
    const totalImported = results.reduce((sum, r) => sum + r.transactionsImported, 0);

    console.log(`Bulk sync completed: ${successCount} success, ${failCount} failed, ${totalImported} transactions imported`);

    return new Response(
      JSON.stringify({
        success: true,
        message: `Synced ${successCount} wallets${failCount > 0 ? `, ${failCount} failed` : ''}. Imported ${totalImported} transactions.`,
        summary: {
          total: profiles.length,
          success: successCount,
          failed: failCount,
          transactionsImported: totalImported
        },
        results
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Bulk sync error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

async function getTradeSafeAccessToken(): Promise<string> {
  const authEndpoint = 'https://auth.tradesafe.co.za/oauth/token';

  const response = await fetch(authEndpoint, {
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

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to get TradeSafe access token (HTTP ${response.status}): ${errorText.slice(0, 300)}`);
  }

  const data = await response.json();
  if (!data?.access_token) {
    throw new Error('TradeSafe auth response missing access_token');
  }
  return data.access_token;
}

async function fetchTradeSafeBalance(tokenId: string, accessToken: string): Promise<number> {
  const isProduction = (Deno.env.get('TRADESAFE_ENVIRONMENT') || 'production') === 'production';
  const graphqlEndpoint = isProduction
    ? 'https://api.tradesafe.co.za/graphql'
    : 'https://api-developer.tradesafe.dev/graphql';

  const query = `
    query GetToken($id: ID!) {
      token(id: $id) {
        id
        balance
      }
    }
  `;

  const response = await fetch(graphqlEndpoint, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      query,
      variables: { id: tokenId }
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`TradeSafe balance request failed (HTTP ${response.status}): ${errorText.slice(0, 300)}`);
  }

  const data = await response.json();

  if (data?.errors?.length) {
    const msg = data.errors.map((e: any) => e?.message).filter(Boolean).join(' | ');
    throw new Error(`TradeSafe balance query error: ${msg || 'Unknown error'}`);
  }

  if (!data?.data?.token) {
    throw new Error('TradeSafe token not found or inaccessible');
  }

  return data.data.token.balance || 0;
}

async function syncWalletHistory(
  supabase: any,
  walletId: string,
  tokenId: string,
  accessToken: string,
  adminId: string
): Promise<number> {
  const isProduction = (Deno.env.get('TRADESAFE_ENVIRONMENT') || 'production') === 'production';
  const graphqlEndpoint = isProduction 
    ? 'https://api.tradesafe.co.za/graphql' 
    : 'https://api-developer.tradesafe.dev/graphql';
  
  // Use tokenStatement query (not nested under token)
  const query = `
    query GetTokenStatement($id: ID!, $first: Int) {
      tokenStatement(id: $id, first: $first) {
        data {
          id
          type
          amount
          reference
          createdAt
          status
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
    body: JSON.stringify({
      query,
      variables: { id: tokenId, first: 100 }
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`TradeSafe statement request failed (HTTP ${response.status}): ${errorText.slice(0, 300)}`);
  }

  const data = await response.json();
  if (data?.errors?.length) {
    const msg = data.errors.map((e: any) => e?.message).filter(Boolean).join(' | ');
    throw new Error(`TradeSafe statement query error: ${msg || 'Unknown error'}`);
  }

  const transactions = data.data?.tokenStatement?.data || [];

  // Get existing references
  const { data: existingEntries } = await supabase
    .from('wallet_ledger')
    .select('external_reference')
    .eq('wallet_id', walletId)
    .not('external_reference', 'is', null);

  const existingRefs = new Set(existingEntries?.map((e: any) => e.external_reference) || []);

  let imported = 0;

  for (const tx of transactions) {
    const refKey = `ts_${tx.id}`;
    if (existingRefs.has(refKey)) continue;

    const mapping = typeMapping[tx.type];
    if (!mapping) continue;

    // Insert directly into wallet_ledger to avoid RPC type casting issues
    const { error } = await supabase
      .from('wallet_ledger')
      .insert({
        wallet_id: walletId,
        type: mapping.type,
        amount: Math.abs(tx.amount),
        direction: mapping.direction,
        status: 'posted',
        external_provider: 'tradesafe',
        external_event_id: tx.id,
        external_reference: refKey,
        occurred_at: tx.createdAt,
        meta: {
          original_type: tx.type,
          reference: tx.reference,
          status: tx.status,
          imported_at: new Date().toISOString(),
          imported_by: adminId,
          bulk_sync: true
        }
      });

    if (!error) imported++;
  }

  // Recalculate balance if we imported anything
  if (imported > 0) {
    await supabase.rpc('recalculate_wallet_balance', { p_wallet_id: walletId });
  }

  return imported;
}
