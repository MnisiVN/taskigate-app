import { createClient } from "https://esm.sh/@supabase/supabase-js@2.58.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type"
};

const JOB_NAME = 'auto-approve-completions';

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
  );

  // Create job run record
  const { data: jobRun, error: jobRunError } = await supabase
    .from('job_runs')
    .insert({
      job_name: JOB_NAME,
      status: 'running',
      started_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (jobRunError) {
    console.error('Failed to create job run record:', jobRunError);
  }

  const jobRunId = jobRun?.id;

  try {
    console.log("🕐 Checking for tasks to auto-approve...");

    // Find tasks in awaiting_review that have passed the 24-hour window
    const twentyFourHoursAgoIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    const { data: tasksToApprove, error: fetchError } = await supabase
      .from("tasks")
      .select(`
        id, 
        title, 
        client_id, 
        accepted_bid_id, 
        completion_requested_at,
        amendments!inner(id, status)
      `)
      .eq("status", "awaiting_review")
      .not("completion_requested_at", "is", null)
      .lt("completion_requested_at", twentyFourHoursAgoIso);

    if (fetchError) throw fetchError;

    if (!tasksToApprove?.length) {
      console.log("✅ No tasks to auto-approve");
      
      // Update job run as completed with no items
      if (jobRunId) {
        await supabase
          .from('job_runs')
          .update({
            status: 'completed',
            completed_at: new Date().toISOString(),
            items_processed: 0,
            errors_count: 0,
            result_summary: { message: 'No tasks to auto-approve' },
          })
          .eq('id', jobRunId);
      }

      return json({
        success: true,
        message: "No tasks to auto-approve",
        count: 0
      });
    }

    console.log(`📋 Found ${tasksToApprove.length} tasks to auto-approve`);

    // Pick correct GraphQL endpoint by env (only exact "production" uses prod)
    const env = (Deno.env.get("TRADESAFE_ENVIRONMENT") || "production").toLowerCase();
    const graphqlEndpoint =
      env === "production"
        ? "https://api.tradesafe.co.za/graphql"
        : "https://api.sandbox.tradesafe.co.za/graphql";

    // Get OAuth token
    const accessToken = await getTradeSafeAccessToken();

    const results: Array<{ taskId: string; success: boolean; error?: string }> = [];
    for (const task of tasksToApprove) {
      try {
        // Skip tasks with pending amendments
        const hasPendingAmendment = (task as any).amendments?.some((a: any) => a.status === 'pending');
        if (hasPendingAmendment) {
          console.log(`⏭️ Skipping task ${task.id} - has pending amendment`);
          results.push({ taskId: task.id, success: true, error: "Skipped - pending amendment" });
          continue;
        }

        console.log(`⏳ Auto-approving task ${task.id} - "${task.title}"`);

        // Get escrow record to look up TradeSafe transaction id
        const { data: escrow, error: escrowError } = await supabase
          .from("escrows")
          .select("provider_ref")
          .eq("ref_type", "task")
          .eq("ref_id", task.id)
          .single();

        if (escrowError || !escrow?.provider_ref) {
          results.push({ taskId: task.id, success: false, error: "No escrow found" });
          continue;
        }

        const transactionId = escrow.provider_ref;

        // Get first allocation (allocations is a plain list on many schemas)
        const allocation = await getTransactionFirstAllocation(graphqlEndpoint, accessToken, transactionId);
        if (!allocation?.id) {
          results.push({ taskId: task.id, success: false, error: "No allocation found" });
          continue;
        }

        let allocationState = allocation.state ?? "";
        console.log(`🔎 Transaction ${transactionId}: allocation=${allocation.id} state=${allocationState}`);

        // Skip DELIVERED state - this is from the legacy email acceptance flow (no longer in use)
        if (allocationState === "DELIVERED") {
          console.log(`⏭️ Skipping task ${task.id} - allocation in DELIVERED state (legacy flow)`);
          results.push({ taskId: task.id, success: true, error: "Skipped - legacy DELIVERED state" });
          continue;
        }

        // Skip if already accepted/disputed/cancelled
        if (["ACCEPTED", "DISPUTED", "CANCELLED"].includes(allocationState)) {
          console.log(`ℹ️ Allocation ${allocation.id} state=${allocationState}, skipping.`);
          results.push({ taskId: task.id, success: true });
          continue;
        }

        const refreshState = async () => {
          try {
            const refreshed = await getTransactionAllocationById(
              graphqlEndpoint,
              accessToken,
              transactionId,
              allocation.id,
            );
            if (refreshed?.state) allocationState = refreshed.state;
            console.log(`🔁 Refreshed allocation ${allocation.id} state=${allocationState}`);
          } catch (e) {
            console.error(`⚠️ Failed to refresh allocation state for ${allocation.id}:`, e);
          }
        };

        const tryStartDelivery = async () => {
          try {
            console.log(`🚚 Starting delivery for allocation ${allocation.id} (state=${allocationState})...`);
            await allocationStartDelivery(graphqlEndpoint, accessToken, allocation.id);
            return true;
          } catch (e) {
            console.error(`⚠️ allocationStartDelivery failed for ${allocation.id}:`, e);
            return false;
          }
        };

        // If allocation isn't ready for acceptance, start delivery first
        if (allocationState !== "DELIVERY_STARTED") {
          await tryStartDelivery();
          // Let state propagate
          await new Promise((r) => setTimeout(r, 1500));
          await refreshState();
        }

        // Accept delivery (auto-approve path)
        let accepted = false;
        let lastAcceptError: string | undefined;

        try {
          console.log(`📤 Accepting delivery for allocation ${allocation.id} (state=${allocationState})...`);
          await allocationAcceptDelivery(graphqlEndpoint, accessToken, allocation.id);
          accepted = true;
        } catch (e: any) {
          lastAcceptError = String(e?.message ?? e);
          console.error(`⚠️ allocationAcceptDelivery failed for ${allocation.id}:`, e);
        }

        // Retry once after attempting startDelivery (some allocations reject accept until delivery is started)
        if (!accepted) {
          console.log(`🔁 Retrying accept after allocationStartDelivery for ${allocation.id}...`);
          await tryStartDelivery();
          await new Promise((r) => setTimeout(r, 1500));
          await refreshState();

          try {
            console.log(`📤 Accepting delivery (retry) for allocation ${allocation.id} (state=${allocationState})...`);
            await allocationAcceptDelivery(graphqlEndpoint, accessToken, allocation.id);
            accepted = true;
          } catch (e: any) {
            lastAcceptError = String(e?.message ?? e);
            console.error(`❌ allocationAcceptDelivery retry failed for ${allocation.id}:`, e);
          }
        }

        if (!accepted) {
          results.push({
            taskId: task.id,
            success: false,
            error: `${lastAcceptError ?? "Failed to accept delivery"} (allocation_state=${allocationState})`,
          });
          continue;
        }

        // Update task status to completed
        const { error: taskUpdateError } = await supabase
          .from("tasks")
          .update({ status: "completed" })
          .eq("id", task.id);
        if (taskUpdateError) console.error(`⚠️ Failed to update task ${task.id} status:`, taskUpdateError);

        // Update escrow status to released
        const { error: escrowUpdateError } = await supabase
          .from("escrows")
          .update({ status: "released" })
          .eq("ref_type", "task")
          .eq("ref_id", task.id);
        if (escrowUpdateError) console.error(`⚠️ Failed to update escrow for task ${task.id}:`, escrowUpdateError);

        console.log(`✅ Successfully auto-approved task ${task.id}`);
        results.push({ taskId: task.id, success: true });
      } catch (e: any) {
        console.error(`❌ Error processing task ${task.id}:`, e);
        results.push({ taskId: task.id, success: false, error: String(e?.message ?? e) });
      }
    }

    const successCount = results.filter((r) => r.success && !r.error).length;
    const errorCount = results.filter((r) => !r.success).length;
    const skippedCount = results.filter((r) => r.success && r.error).length;
    console.log(`✅ Auto-approved ${successCount}/${tasksToApprove.length} tasks`);

    // Update job run as completed
    if (jobRunId) {
      await supabase
        .from('job_runs')
        .update({
          status: errorCount > 0 ? 'completed_with_errors' : 'completed',
          completed_at: new Date().toISOString(),
          items_processed: successCount,
          errors_count: errorCount,
          result_summary: { 
            processed: tasksToApprove.length,
            successful: successCount,
            skipped: skippedCount,
            errors: errorCount,
            results 
          },
        })
        .eq('id', jobRunId);
    }

    return json({
      success: true,
      processed: tasksToApprove.length,
      successful: successCount,
      results
    });
  } catch (error: any) {
    console.error("❌ Auto-approval error:", error);
    
    // Update job run as failed
    if (jobRunId) {
      await supabase
        .from('job_runs')
        .update({
          status: 'failed',
          completed_at: new Date().toISOString(),
          error_details: String(error?.message ?? error),
        })
        .eq('id', jobRunId);
    }

    return json({ success: false, error: String(error?.message ?? error) }, 500);
  }
});

/* ----------------------------- helpers ---------------------------------- */

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" }
  });
}

// OAuth token retrieval
async function getTradeSafeAccessToken() {
  const clientId = Deno.env.get("TRADESAFE_CLIENT_ID");
  const clientSecret = Deno.env.get("TRADESAFE_CLIENT_SECRET");
  if (!clientId || !clientSecret) throw new Error("TradeSafe credentials not configured");

  const tokenUrl = "https://auth.tradesafe.co.za/oauth/token";
  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: clientId,
    client_secret: clientSecret,
    scope: "*"
  });

  let lastErr: unknown;
  for (const delay of [0, 300, 1000]) {
    try {
      if (delay) await new Promise((r) => setTimeout(r, delay));
      const res = await fetch(tokenUrl, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
        body: body.toString()
      });
      const text = await res.text();
      const ct = (res.headers.get("content-type") || "").toLowerCase();
      if (!ct.includes("application/json")) {
        throw new Error(`OAuth expected JSON but got ${ct || "unknown"} (HTTP ${res.status}). Body: ${text.slice(0, 200)}`);
      }
      const json = JSON.parse(text);
      if (!res.ok || !json?.access_token) throw new Error(`OAuth error (HTTP ${res.status}): ${text}`);
      return json.access_token;
    } catch (e) {
      lastErr = e;
    }
  }
  throw new Error(`TradeSafe OAuth failed: ${String(lastErr)}`);
}

// GraphQL helper
async function gql<T>(endpoint: string, accessToken: string, query: string, variables?: Record<string, any>): Promise<T> {
  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      Accept: "application/json"
    },
    body: JSON.stringify({ query, variables }),
    redirect: "manual"
  });
  const text = await res.text();
  const ct = (res.headers.get("content-type") || "").toLowerCase();
  if (!ct.includes("application/json")) {
    throw new Error(`GraphQL expected JSON but got ${ct || "unknown"} (HTTP ${res.status}). Body: ${text.slice(0, 200)}`);
  }
  let json: any;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(`GraphQL JSON parse failed (HTTP ${res.status}). Body: ${text.slice(0, 200)}`);
  }
  if (!res.ok || json.errors?.length) {
    const msgs = (json.errors ?? []).map((e: any) => e.message).join("; ");
    const dbg = (json.errors ?? []).map((e: any) => e?.extensions?.debugMessage).filter(Boolean).join("; ");
    throw new Error(`GraphQL error (HTTP ${res.status}): ${msgs}${dbg ? ` | debug: ${dbg}` : ""}`);
  }
  return json.data as T;
}

// allocations is a PLAIN LIST on your schema
async function getTransactionFirstAllocation(endpoint: string, accessToken: string, transactionId: string): Promise<{ id: string; state?: string } | null> {
  const Q = `
    query ($id: ID!) {
      transaction(id: $id) {
        id
        reference
        state
        allocations { id state title value }
      }
    }
  `;
  const data = await gql<{ transaction: { allocations?: { id: string; state?: string }[] } }>(endpoint, accessToken, Q, { id: transactionId });
  const list = data.transaction?.allocations ?? [];
  return list.length ? list[0] : null;
}

async function getTransactionAllocationById(
  endpoint: string,
  accessToken: string,
  transactionId: string,
  allocationId: string,
): Promise<{ id: string; state?: string } | null> {
  const Q = `
    query ($id: ID!) {
      transaction(id: $id) {
        id
        allocations { id state }
      }
    }
  `;
  const data = await gql<{ transaction: { allocations?: { id: string; state?: string }[] } }>(endpoint, accessToken, Q, { id: transactionId });
  const list = data.transaction?.allocations ?? [];
  return list.find((a) => a.id === allocationId) ?? null;
}

// Start delivery (required before accept if not already started)
async function allocationStartDelivery(endpoint: string, accessToken: string, allocationId: string): Promise<boolean> {
  const M = `
    mutation ($id: ID!) {
      allocationStartDelivery(id: $id) { id state }
    }
  `;
  await gql(endpoint, accessToken, M, { id: allocationId });
  return true;
}

// Accept delivery (instant release)
async function allocationAcceptDelivery(endpoint: string, accessToken: string, allocationId: string): Promise<boolean> {
  const M = `
    mutation ($id: ID!) {
      allocationAcceptDelivery(id: $id) { id state }
    }
  `;
  await gql(endpoint, accessToken, M, { id: allocationId });
  return true;
}
