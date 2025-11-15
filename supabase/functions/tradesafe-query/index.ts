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

    // Auth
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return json({ error: 'Unauthorized' }, 401);
    }

    // Get request body
    const { query, variables } = await req.json();
    if (!query) {
      return json({ error: 'Missing query' }, 400);
    }

    // Get TradeSafe access token
    const accessToken = await getTradeSafeAccessToken();

    // Execute GraphQL query
    const isProduction = (Deno.env.get('TRADESAFE_ENVIRONMENT') || 'production') === 'production';
    const graphqlEndpoint = isProduction 
      ? 'https://api.tradesafe.co.za/graphql' 
      : 'https://api-developer.tradesafe.dev/graphql';

    console.log('Executing TradeSafe query for user:', user.id);

    const response = await fetch(graphqlEndpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ query, variables })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('TradeSafe API error:', errorText);
      throw new Error('TradeSafe API request failed');
    }

    const result = await response.json();

    if (result.errors?.length) {
      console.error('TradeSafe GraphQL errors:', result.errors);
      return json({
        error: result.errors[0]?.message || 'TradeSafe GraphQL error',
        errors: result.errors
      }, 400);
    }

    return json(result.data);

  } catch (error) {
    console.error('Error in tradesafe-query:', error);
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
