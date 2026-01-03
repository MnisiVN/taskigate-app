import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface SyncResult {
  success: boolean;
  userId: string;
  previousBalance: number;
  newBalance: number;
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

    const previousBalance = (wallet.balance || 0) + (wallet.held_balance || 0);

    // Fetch TradeSafe balance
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
          tokenId: profile.tradesafe_token_id
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const difference = tradeSafeBalance - previousBalance;

    // Calculate what the available balance should be
    // TradeSafe balance = total funds in their system
    // Our available = TradeSafe balance - held_balance (pending earnings from escrows)
    const currentHeldBalance = wallet.held_balance || 0;
    const newAvailableBalance = Math.max(0, tradeSafeBalance - currentHeldBalance);

    // Use recalculate_wallet_balance to ensure consistency with ledger
    // This preserves held_balance calculated from ledger entries
    const { error: recalcError } = await supabase.rpc('recalculate_wallet_balance', {
      p_wallet_id: wallet.id
    });

    if (recalcError) {
      console.error('Failed to recalculate wallet:', recalcError);
      // Fall back to direct update preserving held_balance
      const { error: updateError } = await supabase
        .from('wallets')
        .update({
          balance: newAvailableBalance,
          // DO NOT reset held_balance - it represents pending earnings from active escrows
          version: wallet.version + 1,
          updated_at: new Date().toISOString()
        })
        .eq('id', wallet.id);

      if (updateError) {
        console.error('Failed to update wallet:', updateError);
        return new Response(
          JSON.stringify({ 
            success: false, 
            error: 'Failed to update wallet balance',
            userId: targetUserId 
          }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // Log the sync in wallet_ledger if there was a significant difference in available balance
    const availableDifference = newAvailableBalance - wallet.balance;
    if (Math.abs(availableDifference) > 0.01) {
      await supabase.rpc('insert_ledger_entry', {
        p_wallet_id: wallet.id,
        p_type: availableDifference > 0 ? 'top_up' : 'withdrawal',
        p_amount: Math.abs(availableDifference),
        p_direction: availableDifference > 0 ? 'IN' : 'OUT',
        p_external_provider: 'tradesafe_sync',
        p_external_event_id: `sync_${Date.now()}`,
        p_meta: JSON.stringify({
          sync_type: 'manual',
          previous_available: wallet.balance,
          previous_held: currentHeldBalance,
          tradesafe_balance: tradeSafeBalance,
          new_available: newAvailableBalance,
          synced_by: user.id,
          synced_at: new Date().toISOString()
        })
      });
    }

    const result: SyncResult = {
      success: true,
      userId: targetUserId,
      previousBalance,
      newBalance: tradeSafeBalance,
      tradeSafeBalance,
      difference,
      message: Math.abs(difference) < 0.01 
        ? 'Wallet already in sync' 
        : `Wallet synced. ${difference > 0 ? 'Added' : 'Removed'} R${Math.abs(difference).toFixed(2)}`
    };

    console.log('Wallet sync completed:', result);

    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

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
