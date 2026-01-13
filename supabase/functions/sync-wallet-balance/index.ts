import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface SyncResult {
  success: boolean;
  userId: string;
  previousBalance: number;
  previousHeldBalance: number;
  newBalance: number;
  newHeldBalance: number;
  tradeSafeBalance: number;
  difference: number;
  message: string;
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

    // Get authenticated user or admin-provided userId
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

    // Parse request body for optional userId (admin can sync any user)
    let targetUserId = user.id;
    try {
      const body = await req.json();
      if (body.userId) {
        // Check if user is admin
        const { data: isAdmin } = await supabase.rpc('has_role', {
          _user_id: user.id,
          _role: 'admin'
        });
        
        if (isAdmin) {
          targetUserId = body.userId;
        }
      }
    } catch {
      // No body or invalid JSON, use authenticated user
    }

    // Get user's TradeSafe token ID
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('tradesafe_token_id')
      .eq('user_id', targetUserId)
      .single();

    if (profileError || !profile?.tradesafe_token_id) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'No TradeSafe token found for user',
          userId: targetUserId 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get current local wallet
    const { data: wallet, error: walletError } = await supabase
      .from('wallets')
      .select('id, balance, held_balance, version')
      .eq('user_id', targetUserId)
      .single();

    if (walletError || !wallet) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'No wallet found for user',
          userId: targetUserId 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // We reconcile AVAILABLE balance only (TradeSafe currently exposes available balance)
    const previousBalance = Number(wallet.balance || 0);
    const previousHeldBalance = Number(wallet.held_balance || 0);

    // Fetch TradeSafe balance (available)
    const accessToken = await getTradeSafeAccessToken();

    let tradeSafeBalance: number;
    try {
      tradeSafeBalance = await fetchTradeSafeBalance(profile.tradesafe_token_id, accessToken);
    } catch (e: any) {
      return new Response(
        JSON.stringify({
          success: false,
          error: e?.message || 'Could not fetch TradeSafe balance',
          userId: targetUserId,
          tokenId: profile.tradesafe_token_id,
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const localAvailableBalance = previousBalance;
    const localHeldBalance = previousHeldBalance;
    
    // Determine if we need to create a compensating ledger entry for available balance diff
    const availableDiff = tradeSafeBalance - localAvailableBalance;
    const significantDiff = Math.abs(availableDiff) > 0.01;

    if (significantDiff) {
      // Create a compensating ledger entry
      const syncEntryType = availableDiff > 0 ? 'credit' : 'debit';
      const syncDirection = availableDiff > 0 ? 'IN' : 'OUT';

      const { error: ledgerError } = await supabase
        .from('wallet_ledger')
        .insert({
          wallet_id: wallet.id,
          type: syncEntryType,
          amount: Math.abs(availableDiff),
          direction: syncDirection,
          status: 'posted',
          external_provider: 'tradesafe_sync',
          external_event_id: `sync_${Date.now()}_${wallet.id}`,
          meta: {
            sync_type: 'balance',
            previous_balance: localAvailableBalance,
            tradesafe_balance: tradeSafeBalance,
            difference: availableDiff,
            synced_by: user.id
          }
        });

      if (ledgerError) {
        console.error('Failed to create sync ledger entry:', ledgerError);
      }
    }

    // Always use recalculate_wallet_balance to properly calculate both balance and held_balance
    // This function calculates held_balance from active escrows only
    const { error: recalcError } = await supabase.rpc('recalculate_wallet_balance', { 
      p_wallet_id: wallet.id 
    });

    if (recalcError) {
      console.error('Failed to recalculate wallet balance:', recalcError);
      return new Response(
        JSON.stringify({ success: false, error: `Recalculation failed: ${recalcError.message}`, userId: targetUserId }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Fetch the updated wallet to get correct values
    const { data: updatedWallet, error: fetchError } = await supabase
      .from('wallets')
      .select('balance, held_balance')
      .eq('id', wallet.id)
      .single();

    if (fetchError || !updatedWallet) {
      return new Response(
        JSON.stringify({ success: false, error: 'Failed to fetch updated wallet', userId: targetUserId }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const newBalance = updatedWallet.balance || 0;
    const newHeldBalance = updatedWallet.held_balance || 0;

    const result: SyncResult = {
      success: true,
      userId: targetUserId,
      previousBalance: localAvailableBalance,
      previousHeldBalance: localHeldBalance,
      newBalance,
      newHeldBalance,
      tradeSafeBalance,
      difference: availableDiff,
      message: significantDiff
        ? `Wallet synced. Available: R${newBalance.toLocaleString()}, Held: R${newHeldBalance.toLocaleString()}`
        : `Wallet already in sync. Available: R${newBalance.toLocaleString()}, Held: R${newHeldBalance.toLocaleString()}`
    };

    console.log('Wallet sync completed:', result);

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Sync wallet error:', error);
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
    console.error('Failed to get TradeSafe access token:', errorText);
    throw new Error('Failed to get TradeSafe access token');
  }

  const data = await response.json();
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

  console.log('Fetching TradeSafe balance for token:', tokenId);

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

  console.log('TradeSafe balance fetched (ZAR):', data.data.token.balance);

  // TradeSafe returns balance in ZAR (not cents)
  return data.data.token.balance || 0;
}
