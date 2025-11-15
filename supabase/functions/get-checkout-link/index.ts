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
    const tradeSafeId = body?.tradeSafeId ?? null;
    const returnTab = body?.returnTab || 'all';
    if (!tradeSafeId) return json({ error: 'TradeSafe ID is required' }, 400);

    // Call tradesafe-query function with GraphQL mutation
    const { data: queryResult, error: queryError } = await supabase.functions.invoke('tradesafe-query', {
      body: {
        query: `mutation { 
          checkoutLink(
            transactionId: "${tradeSafeId.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}", 
            embed: false
          ) 
        }`,
        variables: {}
      }
    });

    if (queryError) {
      console.error('TradeSafe query error:', queryError);
      throw new Error(queryError.message || 'Failed to get checkout link');
    }

    const checkoutUrl = queryResult?.checkoutLink;
    if (!checkoutUrl) throw new Error('No checkout link returned');

    return json({ success: true, checkoutUrl });
  } catch (error) {
    console.error('Error in get-checkout-link:', error);
    return json({ error: error instanceof Error ? error.message : 'Internal server error' }, 500);
  }
});

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}
