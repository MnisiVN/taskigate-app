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

interface TradeSafeTransaction {
  id: string;
  type: string;
  amount: number;
  reference: string;
  createdAt: string;
  status: string;
}

interface SyncHistoryResult {
  success: boolean;
  userId: string;
  imported: number;
  skipped: number;
  total: number;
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

    // Authenticate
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

    // Parse request body for userId (admin can sync any user)
    let targetUserId = user.id;
    try {
      const body = await req.json();
      if (body.userId) {
        const { data: isAdmin } = await supabase.rpc('has_role', {
          _user_id: user.id,
          _role: 'admin'
        });
        
        if (isAdmin) {
          targetUserId = body.userId;
        }
      }
    } catch {
      // No body or invalid JSON
    }

    console.log(`Syncing wallet history for user: ${targetUserId}`);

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

    // Get wallet
    const { data: wallet, error: walletError } = await supabase
      .from('wallets')
      .select('id')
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

    // Get existing ledger entries with external references
    const { data: existingEntries } = await supabase
      .from('wallet_ledger')
      .select('external_reference')
      .eq('wallet_id', wallet.id)
      .not('external_reference', 'is', null);

    const existingRefs = new Set(existingEntries?.map(e => e.external_reference) || []);
    console.log(`Found ${existingRefs.size} existing entries with references`);

    // Fetch TradeSafe statement
    const accessToken = await getTradeSafeAccessToken();

    let transactions: TradeSafeTransaction[];
    try {
      transactions = await fetchTradeSafeStatement(profile.tradesafe_token_id, accessToken);
    } catch (e: any) {
      return new Response(
        JSON.stringify({
          success: false,
          error: e?.message || 'Could not fetch TradeSafe statement',
          userId: targetUserId,
          tokenId: profile.tradesafe_token_id
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Fetched ${transactions.length} transactions from TradeSafe`);

    // Import missing transactions
    let imported = 0;
    let skipped = 0;

    for (const tx of transactions) {
      const refKey = `ts_${tx.id}`;
      
      if (existingRefs.has(refKey)) {
        skipped++;
        continue;
      }

      const mapping = typeMapping[tx.type];
      if (!mapping) {
        console.log(`Skipping unknown transaction type: ${tx.type}`);
        skipped++;
        continue;
      }

      // Insert directly into wallet_ledger to avoid RPC type casting issues
      const { error: insertError } = await supabase
        .from('wallet_ledger')
        .insert({
          wallet_id: wallet.id,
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
            imported_by: user.id
          }
        });

      if (insertError) {
        console.error(`Failed to insert transaction ${tx.id}:`, insertError);
        skipped++;
      } else {
        imported++;
        console.log(`Imported transaction: ${tx.id} (${tx.type})`);
      }
    }

    // Recalculate wallet balance if we imported anything
    if (imported > 0) {
      await supabase.rpc('recalculate_wallet_balance', { p_wallet_id: wallet.id });
    }

    // Get updated wallet balance
    const { data: updatedWallet } = await supabase
      .from('wallets')
      .select('balance, held_balance')
      .eq('id', wallet.id)
      .single();

    const result: SyncHistoryResult = {
      success: true,
      userId: targetUserId,
      imported,
      skipped,
      total: transactions.length,
      message: imported > 0 
        ? `Imported ${imported} transactions from TradeSafe`
        : 'No new transactions to import'
    };

    console.log('History sync completed:', result);

    return new Response(
      JSON.stringify({ 
        ...result, 
        newBalance: updatedWallet?.balance || 0 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Sync history error:', error);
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

async function fetchTradeSafeStatement(tokenId: string, accessToken: string): Promise<TradeSafeTransaction[]> {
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

  console.log('Fetching TradeSafe statement for token:', tokenId);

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

  const entries = data.data?.tokenStatement?.data || [];
  console.log(`Fetched ${entries.length} transactions from TradeSafe`);
  return entries;
}
