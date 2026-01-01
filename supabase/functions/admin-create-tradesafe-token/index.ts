import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.58.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
};

function getTradeSafeAuthEndpoint(): string {
  const env = (Deno.env.get('TRADESAFE_ENVIRONMENT') || 'production').toLowerCase();
  const isProduction = env === 'production' || env === 'prod';
  // Sandbox uses sandbox.tradesafe.co.za, not tradesafe.dev
  return isProduction 
    ? 'https://auth.tradesafe.co.za/oauth/token' 
    : 'https://auth.sandbox.tradesafe.co.za/oauth/token';
}

function getTradeSafeGraphqlEndpoint(): string {
  const env = (Deno.env.get('TRADESAFE_ENVIRONMENT') || 'production').toLowerCase();
  const isProduction = env === 'production' || env === 'prod';
  // Sandbox uses sandbox.tradesafe.co.za, not tradesafe.dev
  return isProduction 
    ? 'https://api.tradesafe.co.za/graphql' 
    : 'https://api.sandbox.tradesafe.co.za/graphql';
}

async function getTradeSafeAccessToken(): Promise<string> {
  const clientId = Deno.env.get('TRADESAFE_CLIENT_ID');
  const clientSecret = Deno.env.get('TRADESAFE_CLIENT_SECRET');
  
  if (!clientId || !clientSecret) {
    throw new Error('TradeSafe credentials not configured');
  }

  const authEndpoint = getTradeSafeAuthEndpoint();
  console.log(`Fetching TradeSafe access token from: ${authEndpoint}`);

  const response = await fetch(authEndpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: clientId,
      client_secret: clientSecret,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('TradeSafe auth error:', errorText);
    throw new Error(`TradeSafe authentication failed: ${response.status}`);
  }

  const data = await response.json();
  return data.access_token;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Get calling user from auth header and verify they're an admin
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return json({ error: 'Missing authorization header' }, 401);
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user: callingUser }, error: userError } = await supabase.auth.getUser(token);
    
    if (userError || !callingUser) {
      return json({ error: 'Unauthorized' }, 401);
    }

    // Verify admin role
    const { data: roleData } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', callingUser.id)
      .eq('role', 'admin')
      .single();

    if (!roleData) {
      return json({ error: 'Admin access required' }, 403);
    }

    // Get target userId from request body
    const body = await req.json();
    const targetUserId = body.userId;

    if (!targetUserId) {
      return json({ error: 'userId is required' }, 400);
    }

    console.log(`Admin ${callingUser.id} creating TradeSafe token for user ${targetUserId}`);

    // Get target user's profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('first_name, last_name, phone, id_number, tradesafe_token_id')
      .eq('user_id', targetUserId)
      .single();

    if (profileError || !profile) {
      return json({ error: 'Target user profile not found' }, 404);
    }

    // If token already exists, return it
    if (profile.tradesafe_token_id) {
      return json({
        success: true,
        tokenId: profile.tradesafe_token_id,
        message: 'Token already exists'
      });
    }

    // Get target user's email from auth
    const { data: authUser } = await supabase.auth.admin.getUserById(targetUserId);
    const userEmail = authUser?.user?.email;

    if (!userEmail) {
      return json({ error: 'Could not retrieve user email' }, 400);
    }

    // Validate required fields before creating token
    if (!profile.phone) {
      return json({
        error: 'Phone number is required to create a TradeSafe token. User must update their profile.'
      }, 400);
    }

    // Format phone number to international format if needed
    let formattedPhone = profile.phone;
    if (formattedPhone.startsWith('0')) {
      formattedPhone = '+27' + formattedPhone.substring(1);
    }

    console.log('User profile data for token creation:', {
      first_name: profile.first_name,
      last_name: profile.last_name,
      phone: profile.phone,
      formatted_phone: formattedPhone,
      email: userEmail,
      user_id: targetUserId
    });

    // Get TradeSafe access token
    const accessToken = await getTradeSafeAccessToken();
    const graphqlEndpoint = getTradeSafeGraphqlEndpoint();

    // Create token via TradeSafe GraphQL
    const esc = (s: string | null | undefined) => (s ?? '').replace(/\\/g, '\\\\').replace(/"/g, '\\"');

    const mutation = `
      mutation {
        tokenCreate(input: {
          user: {
            givenName: "${esc(profile.first_name || '')}",
            familyName: "${esc(profile.last_name || '')}",
            email: "${esc(userEmail)}",
            mobile: "${esc(formattedPhone)}"
          },
          settings: {
            payout: {
              interval: IMMEDIATE,
              refund: WALLET
            }
          }
        }) {
          id
          name
        }
      }
    `;

    console.log('Sending tokenCreate mutation to TradeSafe');

    const response = await fetch(graphqlEndpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query: mutation }),
    });

    const result = await response.json();
    console.log('TradeSafe response:', result);

    if (result.errors) {
      console.error('TradeSafe GraphQL errors:', result.errors);
      throw new Error(result.errors[0]?.message || 'TradeSafe token creation failed');
    }

    const tokenId = result?.data?.tokenCreate?.id;
    if (!tokenId) {
      console.error('No token ID in TradeSafe response:', result);
      throw new Error('No token ID returned from TradeSafe');
    }

    // Update profile with token ID
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ tradesafe_token_id: tokenId })
      .eq('user_id', targetUserId);

    if (updateError) {
      console.error('Failed to update profile with token:', updateError);
      throw new Error('Failed to save token to profile');
    }

    console.log('Successfully created and saved TradeSafe token:', tokenId);

    return json({
      success: true,
      tokenId: tokenId,
      message: 'Token created successfully'
    });

  } catch (error) {
    console.error('Error in admin-create-tradesafe-token:', error);
    const msg = error instanceof Error ? error.message : 'Internal server error';
    return json({ error: msg }, 500);
  }
});

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}