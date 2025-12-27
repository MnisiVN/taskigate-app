import { createClient } from "https://esm.sh/@supabase/supabase-js@2.58.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const transactionId = url.searchParams.get("transactionId");
    const appOrigin = Deno.env.get("APP_ORIGIN") || "https://preview--taskigate-v1.lovable.app";

    let isWalletDeposit = false;

    // Check if this is a wallet deposit or task payment via escrow lookup
    if (transactionId) {
      const supabase = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      );

      const { data: escrow, error } = await supabase
        .from("escrows")
        .select("ref_type")
        .eq("provider_ref", transactionId)
        .maybeSingle();

      // No escrow found = wallet deposit
      if (!error && !escrow) {
        isWalletDeposit = true;
      }
    } else {
      // No transactionId = assume wallet deposit
      isWalletDeposit = true;
    }

    // Redirect: wallet -> /payments, task -> /my-tasks?tab=awaiting_payment
    const redirectUrl = isWalletDeposit 
      ? `${appOrigin}/payments` 
      : `${appOrigin}/my-tasks?tab=awaiting_payment`;

    console.log("❌ Payment failed. Redirecting to:", redirectUrl);

    return new Response(null, {
      status: 302,
      headers: {
        ...corsHeaders,
        Location: redirectUrl,
      },
    });
  } catch (err) {
    console.error("payment-failure error:", err);
    return new Response("Internal Server Error", {
      status: 500,
      headers: corsHeaders,
    });
  }
});
