import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.58.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } }
    );

    // Auth - verify user is authenticated
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return json({ error: 'Unauthorized' }, 401);
    }

    // Verify user is admin using the has_role function
    const { data: isAdmin, error: roleError } = await supabase
      .rpc('has_role', { _user_id: user.id, _role: 'admin' });
    
    if (roleError || !isAdmin) {
      console.error('Admin check failed:', roleError);
      return json({ error: 'Forbidden - Admin access required' }, 403);
    }

    // Get request parameters
    const url = new URL(req.url);
    const action = url.searchParams.get('action') || 'balance';
    const limit = parseInt(url.searchParams.get('limit') || '20');
    const page = parseInt(url.searchParams.get('page') || '1');

    // Get TradeSafe access token
    const accessToken = await getTradeSafeAccessToken();

    // Determine which GraphQL endpoint to use
    const isProduction = (Deno.env.get('TRADESAFE_ENVIRONMENT') || 'production') === 'production';
    const graphqlEndpoint = isProduction 
      ? 'https://api.tradesafe.co.za/graphql' 
      : 'https://api-developer.tradesafe.dev/graphql';

    if (action === 'balance') {
      // Query the organization's profile (where platform fees accumulate)
      // This is the authenticated organization's account, not a token
      const query = `
        query GetOrganizationProfile {
          profile {
            id
            name
            balance
            type
            reference
            organization {
              id
              name
              registration
            }
          }
        }
      `;

      console.log('Fetching organization profile balance from TradeSafe...');

      const response = await fetch(graphqlEndpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ query })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('TradeSafe API error:', errorText);
        throw new Error('Failed to fetch platform wallet balance');
      }

      const result = await response.json();
      
      console.log('TradeSafe profile response:', JSON.stringify(result, null, 2));
      
      if (result.errors?.length) {
        console.error('TradeSafe GraphQL errors:', result.errors);
        return json({ error: result.errors[0]?.message || 'TradeSafe error' }, 400);
      }

      const profile = result.data?.profile;
      
      return json({
        tokenId: profile?.id || 'organization',
        balance: profile?.balance || 0,
        name: profile?.name || profile?.organization?.name || 'Platform Wallet',
        reference: profile?.reference,
        type: profile?.type,
        organization: profile?.organization
      });

    } else if (action === 'statement') {
      // Fetch the organization's transaction statement
      // Using profileStatement for the authenticated organization's transactions
      const query = `
        query GetProfileStatement($first: Int, $page: Int) {
          profileStatement(first: $first, page: $page) {
            data {
              type
              amount
              status
              reference
              createdAt
              updatedAt
            }
            paginatorInfo {
              currentPage
              lastPage
              total
              perPage
              hasMorePages
            }
          }
        }
      `;

      console.log(`Fetching organization statement: page=${page}, limit=${limit}`);

      const response = await fetch(graphqlEndpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ 
          query, 
          variables: { first: limit, page } 
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('TradeSafe API error:', errorText);
        throw new Error('Failed to fetch platform wallet statement');
      }

      const result = await response.json();
      
      console.log('TradeSafe statement response:', JSON.stringify(result, null, 2));
      
      if (result.errors?.length) {
        console.error('TradeSafe GraphQL errors:', result.errors);
        return json({ error: result.errors[0]?.message || 'TradeSafe error' }, 400);
      }

      const statement = result.data?.profileStatement;
      return json({
        transactions: statement?.data || [],
        pagination: statement?.paginatorInfo || {
          currentPage: page,
          lastPage: 1,
          total: 0,
          perPage: limit,
          hasMorePages: false
        }
      });

    } else {
      return json({ error: 'Invalid action' }, 400);
    }

  } catch (error) {
    console.error('Error in get-platform-wallet-info:', error);
    const msg = error instanceof Error ? error.message : 'Internal server error';
    return json({ error: msg }, 500);
  }
});

async function getTradeSafeAccessToken(): Promise<string> {
  const authEndpoint = 'https://auth.tradesafe.co.za/oauth/token';
  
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

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}
