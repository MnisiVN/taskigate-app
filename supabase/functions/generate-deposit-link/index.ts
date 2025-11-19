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

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) return json({ error: 'Unauthorized' }, 401);

    const body = await req.json().catch(() => ({}));
    const { tokenId, amount } = body;
    
    if (!tokenId) return json({ error: 'Token ID is required' }, 400);
    if (!amount || amount <= 0) return json({ error: 'Valid amount is required' }, 400);

    console.log(`Generating deposit link for token ${tokenId} with amount ${amount}`);

    // Call tradesafe-query function with GraphQL mutation
    const { data: queryResult, error: queryError } = await supabase.functions.invoke('tradesafe-query', {
      body: {
        query: `
          mutation tokenDeposit($id: ID!, $value: Int!, $embed: Boolean, $minutes: Int) {
            tokenDeposit(id: $id, value: $value, embed: $embed, minutes: $minutes) {
              id
              url
              expiresAt
            }
          }
        `,
        variables: { 
          id: tokenId, 
          value: Math.round(parseFloat(amount) * 100), // Convert ZAR to cents
          embed: false,
          minutes: 15
        }
      }
    });

    if (queryError) {
      console.error('TradeSafe query error:', queryError);
      throw new Error(queryError.message || 'Failed to generate deposit link');
    }

    const depositLink = queryResult?.tokenDeposit;
    if (!depositLink?.url) throw new Error('No deposit link returned');

    console.log(`Deposit link generated successfully: ${depositLink.id}`);

    return json({ 
      success: true, 
      depositUrl: depositLink.url,
      expiresAt: depositLink.expiresAt 
    });
  } catch (error) {
    console.error('Error in generate-deposit-link:', error);
    return json({ error: error instanceof Error ? error.message : 'Internal server error' }, 500);
  }
});

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}
