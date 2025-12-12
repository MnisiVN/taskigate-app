import { createClient } from "https://esm.sh/@supabase/supabase-js@2.58.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type"
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const transactionId = url.searchParams.get("transactionId"); // TradeSafe id (e.g. 31EeiDRv...)
    const reference = url.searchParams.get("reference"); // May be short code like TSDZS6CJ OR your own string
    const returnTab = url.searchParams.get("returnTab") || "client-pending-payment";
    const appOrigin = Deno.env.get("APP_ORIGIN") || "https://preview--taskigate-v1.lovable.app";

    // Use SERVICE ROLE because TradeSafe won't pass Authorization headers
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "" // REQUIRED here
    );

    let taskId = null;
    let isWalletDeposit = false;

    // 1) Prefer mapping via transactionId -> escrows.provider_ref
    if (transactionId) {
      const { data: escrow, error } = await supabase
        .from("escrows")
        .select("ref_type, ref_id")
        .eq("provider_ref", transactionId)
        .maybeSingle();

      if (!error && escrow?.ref_type === "task" && escrow?.ref_id) {
        taskId = String(escrow.ref_id);
      } else if (!error && !escrow) {
        // No escrow found = wallet deposit
        isWalletDeposit = true;
      }
    }

    // 2) Fallback: if your reference was "task-<uuid>", derive task id
    if (!taskId && reference && reference.startsWith("task-")) {
      taskId = reference.slice(5);
    } else if (!taskId && !isWalletDeposit) {
      // No task reference found = likely wallet deposit
      isWalletDeposit = true;
    }

    // 3) Redirect based on payment type
    const redirectUrl = isWalletDeposit
      ? `${appOrigin}/my-office`
      : `${appOrigin}/my-tasks?tab=${returnTab}`;

    console.log("❌ Payment failed. Redirecting user to:", redirectUrl);

    // Return a 302 with Location (explicit)
    return new Response(null, {
      status: 302,
      headers: {
        ...corsHeaders,
        Location: redirectUrl
      }
    });
  } catch (err) {
    console.error("payment-failure error:", err);
    return new Response("Internal Server Error", {
      status: 500,
      headers: corsHeaders
    });
  }
});
