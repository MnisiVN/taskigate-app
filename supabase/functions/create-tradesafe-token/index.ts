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
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Get user from auth header
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return json({ error: 'Missing authorization header' }, 401);
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    
    if (userError || !user) {
      return json({ error: 'Unauthorized' }, 401);
    }

    // Get user profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('first_name, last_name, phone, id_number, tradesafe_token_id')
      .eq('user_id', user.id)
      .single();

    if (profileError || !profile) {
      return json({ error: 'Profile not found' }, 404);
    }

    // If token already exists, return it
    if (profile.tradesafe_token_id) {
      return json({
        success: true,
        tokenId: profile.tradesafe_token_id,
        message: 'Token already exists'
      });
    }

    // Validate required fields before creating token
    if (!profile.phone) {
      return json({
        error: 'Phone number is required to create a TradeSafe token. Please update your profile.'
      }, 400);
    }

    // Create token via TradeSafe GraphQL using tradesafe-query function
    const esc = (s: string | null | undefined) => (s ?? '').replace(/\\/g, '\\\\').replace(/"/g, '\\"');

    // Format phone number to international format if needed
    let formattedPhone = profile.phone;
    if (formattedPhone.startsWith('0')) {
      formattedPhone = '+27' + formattedPhone.substring(1);
    }

    // Validate and log user data before creating token
    console.log('User profile data for token creation:', {
      first_name: profile.first_name,
      last_name: profile.last_name,
      phone: profile.phone,
      formatted_phone: formattedPhone,
      id_number: profile.id_number,
      email: user.email,
      user_id: user.id
    });

    // TradeSafe requires all fields - using empty strings for missing optional data
      const mutation = `
        mutation {
          tokenCreate(input: {
            user: {
              givenName: "${esc(profile.first_name || '')}",
              familyName: "${esc(profile.last_name || '')}",
              email: "${esc(user.email || '')}",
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

    console.log('Creating TradeSafe token for user:', user.id);

    // Call tradesafe-query function with auth header
    const { data: result, error: queryError } = await supabase.functions.invoke('tradesafe-query', {
      body: {
        query: mutation,
        variables: {}
      },
      headers: {
        Authorization: authHeader
      }
    });

    if (queryError) {
      console.error('TradeSafe query error:', queryError);
      throw new Error(queryError.message || 'Failed to create TradeSafe token');
    }

    console.log('TradeSafe response:', result);

    const tokenId = result?.tokenCreate?.id;
    if (!tokenId) {
      console.error('No token ID in TradeSafe response:', result);
      throw new Error('No token ID returned from TradeSafe');
    }

    // Update profile with token ID
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ tradesafe_token_id: tokenId })
      .eq('user_id', user.id);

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
    console.error('Error in create-tradesafe-token:', error);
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
