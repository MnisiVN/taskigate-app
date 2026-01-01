import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Module-level admin client (service role only)
const supabaseAdmin = createClient(
  Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
  { auth: { persistSession: false, autoRefreshToken: false } }
);

// Module-level caches
let cachedAccessToken: { token: string; exp: number } | null = null;
let cachedAgentToken: string | null = Deno.env.get("TRADESAFE_PLATFORM_AGENT_TOKEN") ?? null;

// ============= Circuit Breaker =============
enum CircuitState {
  CLOSED = 'CLOSED',     // Normal operation
  OPEN = 'OPEN',         // Failing fast
  HALF_OPEN = 'HALF_OPEN' // Testing recovery
}

interface CircuitBreakerConfig {
  failureThreshold: number;      // Number of failures before opening
  successThreshold: number;      // Number of successes to close from half-open
  timeout: number;               // Time in ms before attempting to close
  monitoringPeriod: number;      // Time window for counting failures
}

class CircuitBreaker {
  private state: CircuitState = CircuitState.CLOSED;
  private failureCount = 0;
  private successCount = 0;
  private lastFailureTime: number | null = null;
  private lastStateChange: number = Date.now();
  private config: CircuitBreakerConfig;

  constructor(config: Partial<CircuitBreakerConfig> = {}) {
    this.config = {
      failureThreshold: config.failureThreshold ?? 5,
      successThreshold: config.successThreshold ?? 2,
      timeout: config.timeout ?? 60000, // 1 minute
      monitoringPeriod: config.monitoringPeriod ?? 120000, // 2 minutes
    };
  }

  async execute<T>(operation: () => Promise<T>, correlationId: string): Promise<T> {
    // Check if circuit should transition from OPEN to HALF_OPEN
    if (this.state === CircuitState.OPEN) {
      const now = Date.now();
      if (now - this.lastStateChange >= this.config.timeout) {
        console.log(`[${correlationId}] 🔄 Circuit transitioning to HALF_OPEN`);
        this.state = CircuitState.HALF_OPEN;
        this.successCount = 0;
        this.lastStateChange = now;
      } else {
        const waitTime = Math.ceil((this.config.timeout - (now - this.lastStateChange)) / 1000);
        console.error(`[${correlationId}] ⚡ Circuit OPEN - failing fast (retry in ${waitTime}s)`);
        throw new Error(`TradeSafe service is temporarily unavailable. Please try again in ${waitTime} seconds.`);
      }
    }

    try {
      const result = await operation();
      this.onSuccess(correlationId);
      return result;
    } catch (error) {
      this.onFailure(correlationId);
      throw error;
    }
  }

  private onSuccess(correlationId: string) {
    this.failureCount = 0;
    
    if (this.state === CircuitState.HALF_OPEN) {
      this.successCount++;
      console.log(`[${correlationId}] ✅ Circuit HALF_OPEN success ${this.successCount}/${this.config.successThreshold}`);
      
      if (this.successCount >= this.config.successThreshold) {
        console.log(`[${correlationId}] 🟢 Circuit CLOSED - service recovered`);
        this.state = CircuitState.CLOSED;
        this.successCount = 0;
        this.lastStateChange = Date.now();
      }
    }
  }

  private onFailure(correlationId: string) {
    const now = Date.now();
    
    // Reset count if outside monitoring period
    if (this.lastFailureTime && (now - this.lastFailureTime) > this.config.monitoringPeriod) {
      this.failureCount = 0;
    }
    
    this.failureCount++;
    this.lastFailureTime = now;
    
    console.error(`[${correlationId}] ❌ Circuit failure ${this.failureCount}/${this.config.failureThreshold}`);
    
    if (this.state === CircuitState.HALF_OPEN) {
      console.error(`[${correlationId}] 🔴 Circuit OPEN - half-open test failed`);
      this.state = CircuitState.OPEN;
      this.lastStateChange = now;
      this.successCount = 0;
    } else if (this.state === CircuitState.CLOSED && this.failureCount >= this.config.failureThreshold) {
      console.error(`[${correlationId}] 🔴 Circuit OPEN - threshold reached`);
      this.state = CircuitState.OPEN;
      this.lastStateChange = now;
    }
  }

  getState(): CircuitState {
    return this.state;
  }

  getStats() {
    return {
      state: this.state,
      failureCount: this.failureCount,
      successCount: this.successCount,
      lastFailureTime: this.lastFailureTime,
      lastStateChange: this.lastStateChange,
    };
  }
}

// Global circuit breaker instance
const tradeSafeCircuitBreaker = new CircuitBreaker({
  failureThreshold: 5,    // Open after 5 failures
  successThreshold: 2,    // Close after 2 successes in half-open
  timeout: 60000,         // Try again after 1 minute
  monitoringPeriod: 120000 // Count failures over 2 minutes
});

// ============= Tier-Based Fee Calculation =============
// Big 5 Tier System - Platform Fee based on 90-day rolling earnings + performance metrics
interface TierThreshold {
  minEarnings: number;
  completionRate: number;
  rating: number;
  maxStrikes: number;
  fee: number;
}

const tierThresholds: TierThreshold[] = [
  { minEarnings: 75000, completionRate: 92, rating: 4.7, maxStrikes: 0, fee: 6 },   // Lion
  { minEarnings: 35000, completionRate: 90, rating: 4.6, maxStrikes: 0, fee: 8 },   // Elephant
  { minEarnings: 15000, completionRate: 88, rating: 4.5, maxStrikes: 1, fee: 10 },  // Leopard
  { minEarnings: 5000, completionRate: 85, rating: 4.4, maxStrikes: 2, fee: 12 },   // Rhino
  { minEarnings: 0, completionRate: 80, rating: 4.3, maxStrikes: 2, fee: 14 },      // Buffalo (default)
];

interface TaskerMetrics {
  earnings90Days: number;
  completionRate: number;
  rating: number;
  strikes: number;
}

/**
 * Get effective tier fee considering ALL requirements (earnings, completion rate, rating, strikes)
 * Returns the fee for the highest tier where ALL requirements are met
 */
function getEffectiveTierFeePercent(metrics: TaskerMetrics): number {
  for (const tier of tierThresholds) {
    const meetsEarnings = metrics.earnings90Days >= tier.minEarnings;
    const meetsCompletionRate = metrics.completionRate >= tier.completionRate;
    const meetsRating = metrics.rating >= tier.rating;
    const meetsStrikes = metrics.strikes <= tier.maxStrikes;
    
    if (meetsEarnings && meetsCompletionRate && meetsRating && meetsStrikes) {
      return tier.fee;
    }
  }
  return 14; // Buffalo default
}

// Legacy function for backward compatibility
function getTierFeePercent(earnings90Days: number): number {
  for (const tier of tierThresholds) {
    if (earnings90Days >= tier.minEarnings) {
      return tier.fee;
    }
  }
  return 14; // Buffalo default
}

/**
 * Calculate tasker metrics for tier fee (fallback when frontend doesn't provide fee)
 * This makes the TradeSafe API call to get 90-day earnings
 */
async function calculateTaskerMetrics(taskerId: string, rating: number, correlationId: string): Promise<TaskerMetrics> {
  // Get tasker's TradeSafe token for earnings lookup
  const { data: taskerProfileData } = await supabaseAdmin
    .from("profiles")
    .select("tradesafe_token_id")
    .eq("user_id", taskerId)
    .single();
  
  let earnings90Days = 0;
  
  // Fetch 90-day earnings from TradeSafe API (same source as frontend hook)
  if (taskerProfileData?.tradesafe_token_id) {
    try {
      const isProduction = (Deno.env.get("TRADESAFE_ENVIRONMENT") || "production") === "production";
      const graphqlEndpoint = isProduction
        ? "https://api.tradesafe.co.za/graphql"
        : "https://api.sandbox.tradesafe.co.za/graphql";
      
      // Get access token for TradeSafe API
      const earningsAccessToken = await getCachedAccessToken();
      
      // Use same GraphQL query as tradeSafeClient.getStatement()
      const statementQuery = `
        query GetTokenStatement($id: ID!, $first: Int) {
          tokenStatement(id: $id, first: $first) {
            data {
              type
              amount
              createdAt
            }
          }
        }
      `;
      
      const response = await fetch(graphqlEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${earningsAccessToken}`,
        },
        body: JSON.stringify({
          query: statementQuery,
          variables: {
            id: taskerProfileData.tradesafe_token_id,
            first: 100,
          },
        }),
      });
      
      const result = await response.json();
      const statementData = result?.data?.tokenStatement?.data || [];
      
      // Calculate 90-day earnings (same logic as useTradeSafe90DayEarnings hook)
      const ninetyDaysAgo = new Date();
      ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
      
      for (const entry of statementData) {
        // Only count credit/release/payout entries (money coming in)
        if (entry.type === "CREDIT" || entry.type === "RELEASE" || entry.type === "PAYOUT") {
          const entryDate = new Date(entry.createdAt || entry.date);
          // Check if within 90-day window
          if (entryDate > ninetyDaysAgo) {
            earnings90Days += Math.abs(entry.amount);
          }
        }
      }
      
      console.log(`[${correlationId}] TradeSafe 90-day earnings for tasker: R${earnings90Days}`);
    } catch (err) {
      console.warn(`[${correlationId}] Failed to fetch TradeSafe earnings, using 0:`, err);
      earnings90Days = 0;
    }
  }
  
  // Get accepted bids for this tasker to calculate completion rate
  const { data: taskerBids } = await supabaseAdmin
    .from("bids")
    .select("task_id")
    .eq("tasker_id", taskerId)
    .eq("status", "accepted");
  
  let completionRate = 100;
  let strikes = 0;
  
  if (taskerBids && taskerBids.length > 0) {
    const taskIds = taskerBids.map((b: any) => b.task_id);
    
    // Get tasks to calculate completion rate
    const { data: tasks } = await supabaseAdmin
      .from("tasks")
      .select("status")
      .in("id", taskIds);
    
    if (tasks && tasks.length > 0) {
      const completed = tasks.filter((t: any) => t.status === "completed").length;
      const cancelled = tasks.filter((t: any) => 
        t.status === "cancelled" || t.status === "cancelled_pending_refund"
      ).length;
      const total = completed + cancelled;
      completionRate = total > 0 ? Math.round((completed / total) * 100) : 100;
    }
    
    // Get active strikes count
    const { data: activeStrikes } = await supabaseAdmin
      .from("strikes")
      .select("id")
      .eq("user_id", taskerId)
      .is("revoked_at", null)
      .or("expires_at.is.null,expires_at.gt.now()");
    
    strikes = activeStrikes?.length ?? 0;
  }
  
  return { earnings90Days, completionRate, rating, strikes };
}

// Per-request user client (RLS-protected)
function userClient(req: Request) {
  return createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_ANON_KEY") ?? "",
    {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } }
    }
  );
}

// Decode JWT locally (no auth.getUser() call)
function decodeJWT(authHeader: string | null): string | null {
  if (!authHeader?.startsWith("Bearer ")) return null;
  try {
    const token = authHeader.substring(7);
    const payload = token.split(".")[1];
    const decoded = JSON.parse(atob(payload));
    return decoded.sub ?? null;
  } catch {
    return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const correlationId = crypto.randomUUID();
  const startTime = Date.now();
  const timings: Record<string, number> = {};

  try {
    // Create user client for RLS-protected reads
    const supabase = userClient(req);

    // 1. Auth (decode JWT locally, no auth.getUser())
    const authStart = Date.now();
    const userId = decodeJWT(req.headers.get("Authorization"));
    timings.auth = Date.now() - authStart;
    
    if (!userId) {
      console.error(`[${correlationId}] Auth failed: invalid JWT`);
      return json({ 
        error: "Authentication required", 
        message: "Please log in to accept bids",
        correlationId 
      }, 401);
    }

    // 2. Get bidId and optional platformFeePercent from frontend
    const body = await req.json().catch(() => ({}));
    const bidId = body?.bidId ?? null;
    const frontendFeePercent = body?.platformFeePercent ?? null;
    
    if (!bidId) return json({ 
      error: "Invalid request", 
      message: "Bid ID is required to accept a bid",
      correlationId 
    }, 400);

    // 3. Load bid + task
    const loadStart = Date.now();
    const { data: bid, error: bidError } = await supabase
      .from("bids")
      .select("id, task_id, tasker_id, amount, eta_days, tasks!bids_task_id_tasks_fkey!inner(id, client_id, title)")
      .eq("id", bidId)
      .single();

    if (bidError || !bid) {
      console.error(`[${correlationId}] Bid not found:`, bidError);
      return json({ 
        error: "Bid not found", 
        message: "This bid may have been withdrawn or deleted",
        correlationId 
      }, 404);
    }

    const task = Array.isArray(bid.tasks) ? bid.tasks[0] : bid.tasks;
    if (task.client_id !== userId) {
      console.error(`[${correlationId}] Unauthorized: user ${userId} is not task owner`);
      return json({ 
        error: "Unauthorized", 
        message: "Only the task owner can accept bids",
        correlationId 
      }, 403);
    }
    timings.load = Date.now() - loadStart;

    // 4. Bypass mode (fast path)
    if (Deno.env.get("BYPASS_TRADESAFE") === "true") {
      const persistStart = Date.now();
      const mockTransactionId = `MOCK-${Date.now()}`;
      
      const { data: result, error: rpcError } = await supabaseAdmin.rpc(
        "accept_bid_and_create_escrow",
        {
          p_bid_id: bidId,
          p_tradesafe_transaction_id: mockTransactionId,
          p_escrow_amount: bid.amount
        }
      ).single();

      if (rpcError) throw rpcError;
      timings.persist = Date.now() - persistStart;
      timings.total = Date.now() - startTime;

      const rpcResult = result as any;
      console.log(`[${correlationId}] Bypass mode success. Timings:`, timings);
      return json({
        success: true,
        message: "Bid accepted (bypass mode)",
        data: {
          bidId: rpcResult.bid_id,
          taskId: rpcResult.task_id,
          taskerId: rpcResult.tasker_id,
          escrowId: rpcResult.escrow_id,
          paymentUrl: "#",
        },
        timings,
        correlationId,
      });
    }

    // 5. Determine if we can skip TradeSafe API call for tier calculation
    // If frontend provides a valid fee (6-14%), use it directly to save latency
    const useFrontendFee = typeof frontendFeePercent === 'number' && 
                           frontendFeePercent >= 6 && 
                           frontendFeePercent <= 14;
    
    // 6. Fetch profiles + tokens in parallel (skip metrics if using frontend fee)
    const parallelStart = Date.now();
    const [profilesResult, platformToken, accessToken] = await Promise.all([
      supabase
        .from("profiles")
        .select("user_id, tradesafe_token_id, rating")
        .in("user_id", [task.client_id, bid.tasker_id]),
      getCachedPlatformToken(),
      getCachedAccessToken(),
    ]);
    
    if (profilesResult.error || !profilesResult.data) {
      throw new Error(`Failed to fetch profiles: ${profilesResult.error?.message}`);
    }
    
    const profileMap = new Map(profilesResult.data.map(p => [p.user_id, p]));
    const clientProfile = profileMap.get(task.client_id);
    const taskerProfile = profileMap.get(bid.tasker_id);
    
    if (!clientProfile || !taskerProfile) {
      throw new Error("Missing profile data for client or tasker");
    }
    
    // Use frontend fee or calculate tier-based platform fee
    let tierFeePercent: number;
    
    if (useFrontendFee) {
      tierFeePercent = frontendFeePercent;
      console.log(`[${correlationId}] Using frontend platform fee: ${tierFeePercent}% (skipped TradeSafe API call)`);
    } else {
      // Fallback: calculate fee from metrics (only if frontend didn't provide it)
      console.log(`[${correlationId}] Frontend fee not provided, calculating from tasker metrics...`);
      
      const taskerMetrics = await calculateTaskerMetrics(bid.tasker_id, taskerProfile.rating ?? 5.0, correlationId);
      tierFeePercent = getEffectiveTierFeePercent(taskerMetrics);
      console.log(`[${correlationId}] Calculated tasker metrics: earnings=R${taskerMetrics.earnings90Days}, completion=${taskerMetrics.completionRate}%, rating=${taskerMetrics.rating}, strikes=${taskerMetrics.strikes} -> Fee: ${tierFeePercent}%`);
    }
    
    timings.parallel = Date.now() - parallelStart;

    // 6. Precondition: both must have tradesafe_token_id
    if (!clientProfile.tradesafe_token_id) {
      console.error(`[${correlationId}] Client missing tradesafe_token_id`);
      return json({
        error: "Profile incomplete",
        message: "Please complete your payment profile before accepting bids. Go to My Office > Profile to set up payments.",
        correlationId,
      }, 412);
    }
    if (!taskerProfile.tradesafe_token_id) {
      console.error(`[${correlationId}] Tasker missing tradesafe_token_id`);
      return json({
        error: "Tasker profile incomplete",
        message: "The tasker hasn't completed their payment profile yet. Please ask them to complete their profile in My Office.",
        correlationId,
      }, 412);
    }

    // TradeSafe token already fetched in parallel block
    timings.tsAuth = 0; // Already measured in parallel

    // 8. Create TradeSafe transaction (id-only, no depositLink) - wrapped with circuit breaker
    const tsCallStart = Date.now();
    const isProduction = (Deno.env.get("TRADESAFE_ENVIRONMENT") || "production") === "production";
    const graphqlEndpoint = isProduction
      ? "https://api.tradesafe.co.za/graphql"
      : "https://api.sandbox.tradesafe.co.za/graphql";

    // Use tier-based fee instead of hardcoded value
    const commissionValue = tierFeePercent;
    const commissionType = (Deno.env.get("TRADESAFE_AGENT_FEE_TYPE") || "PERCENT").toUpperCase();
    const commissionAllocation = (Deno.env.get("TRADESAFE_AGENT_FEE_ALLOCATION") || "SELLER").toUpperCase();

    const rawTitle = (task.title ?? "").trim();
    const safeTitle = rawTitle.length > 0 ? `Task Bid - ${rawTitle}` : `Task Bid - ${bid.task_id}`;
    const reference = `task-${bid.task_id}`;
    const allocDescription = rawTitle.length > 0 ? rawTitle : "Task payment";
    
    const esc = (s: string | null | undefined) => (s ?? "").replace(/\\/g, "\\\\").replace(/"/g, '\\"');

    // Ensure daysToDeliver is at least 1 (TradeSafe requirement)
    const daysToDeliver = Math.max(1, bid.eta_days || 1);

    const txMutation = `
      mutation {
        transactionCreate(input: {
          title: "${esc(safeTitle)}",
          description: "${esc(allocDescription)}",
          industry: GENERAL_GOODS_SERVICES,
          currency: ZAR,
          feeAllocation: AGENT,
          reference: "${esc(reference)}",
          allocations: { create: [{
            title: "Task Completion Payment",
            description: "Payment to tasker for completing the task",
            value: ${bid.amount},
            daysToDeliver: ${daysToDeliver},
            daysToInspect: 1
          }]},
          parties: { create: [
            { token: "${esc(clientProfile.tradesafe_token_id)}", role: BUYER },
            { token: "${esc(taskerProfile.tradesafe_token_id)}", role: SELLER },
            { token: "${esc(platformToken)}", role: AGENT, fee: ${commissionValue}, feeType: ${commissionType}, feeAllocation: ${commissionAllocation} }
          ]}
        }) { id reference }
      }
    `;

    // Wrap TradeSafe call with circuit breaker
    const txData = await tradeSafeCircuitBreaker.execute(
      () => gqlWithTimeout(accessToken, graphqlEndpoint, txMutation, 3000, correlationId),
      correlationId
    );
    
    const tsId = txData?.transactionCreate?.id;
    if (!tsId) {
      console.error(`[${correlationId}] No transaction ID from TradeSafe. Response:`, txData);
      throw new Error("Payment processor error. Unable to create escrow transaction. Please try again.");
    }
    timings.tradesafe = Date.now() - tsCallStart;
    
    // Log circuit breaker stats
    const cbStats = tradeSafeCircuitBreaker.getStats();
    console.log(`[${correlationId}] Circuit breaker stats:`, cbStats);

    // 9. Persist to DB using RPC (atomic) - include platform fee percentage
    const persistStart = Date.now();
    const { data: result, error: rpcError } = await supabaseAdmin.rpc(
      "accept_bid_and_create_escrow",
      {
        p_bid_id: bidId,
        p_tradesafe_transaction_id: tsId,
        p_escrow_amount: bid.amount,
        p_platform_fee_percent: tierFeePercent
      }
    ).single();

    if (rpcError) {
      console.error(`[${correlationId}] DB persist failed:`, rpcError);
      throw new Error(`Failed to save bid acceptance. ${rpcError.message}. Please contact support if this persists.`);
    }
    timings.persist = Date.now() - persistStart;
    timings.total = Date.now() - startTime;

    const rpcResult = result as any;

    // 10. Success
    console.log(`[${correlationId}] Success. Timings:`, timings);
    
    // Alert on slow operations
    if (timings.total > 3000) {
      console.warn(`[${correlationId}] ⚠️ SLOW TOTAL: ${timings.total}ms > 3000ms`);
    }
    if (timings.tradesafe > 2000) {
      console.warn(`[${correlationId}] ⚠️ SLOW TRADESAFE: ${timings.tradesafe}ms > 2000ms`);
    }
    if (timings.persist > 300) {
      console.warn(`[${correlationId}] ⚠️ SLOW PERSIST: ${timings.persist}ms > 300ms`);
    }
    if (timings.auth > 150) {
      console.warn(`[${correlationId}] ⚠️ SLOW AUTH: ${timings.auth}ms > 150ms`);
    }

    return json({
      success: true,
      message: "Bid accepted and escrow created successfully",
      data: {
        bidId: rpcResult.bid_id,
        taskId: rpcResult.task_id,
        taskerId: rpcResult.tasker_id,
        escrowId: rpcResult.escrow_id,
        tradeSafeId: tsId,
        reference,
      },
      timings,
      correlationId,
    });

  } catch (error) {
    timings.total = Date.now() - startTime;
    console.error(`[${correlationId}] Error:`, error);
    
    const msg = error instanceof Error ? error.message : "An unexpected error occurred";
    
    // Check if it's a circuit breaker error
    if (msg.includes("temporarily unavailable") || msg.includes("retry in")) {
      return json({ 
        error: "Payment service unavailable",
        message: msg,
        timings, 
        correlationId,
        circuitBreakerState: tradeSafeCircuitBreaker.getState(),
        retryable: true
      }, 503); // Service Unavailable
    }
    
    // Check for network/timeout errors
    if (msg.includes("timeout") || msg.includes("network") || msg.includes("fetch")) {
      return json({ 
        error: "Connection error",
        message: "Unable to connect to payment service. Please check your connection and try again.",
        timings,
        correlationId,
        retryable: true
      }, 504);
    }
    
    // Generic error with helpful message
    return json({ 
      error: "Failed to accept bid",
      message: msg,
      timings, 
      correlationId 
    }, 500);
  }
});

// ============= Helpers =============

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// Cache platform token in memory (single DB hit max)
async function getCachedPlatformToken(): Promise<string> {
  if (cachedAgentToken) return cachedAgentToken;

  const { data: setting } = await supabaseAdmin
    .from("platform_settings")
    .select("value_json")
    .eq("key", "tradesafe_agent_token")
    .maybeSingle();

  if (setting?.value_json && typeof setting.value_json === "string") {
    cachedAgentToken = setting.value_json;
    return setting.value_json;
  }

  throw new Error("Platform agent token not found in settings. Please configure TRADESAFE_PLATFORM_AGENT_TOKEN or add to platform_settings table.");
}

// Cache OAuth token in memory with 3-min cushion (180s) to avoid frequent refreshes
async function getCachedAccessToken(): Promise<string> {
  const now = Math.floor(Date.now() / 1000);

  // Check memory cache first (180s cushion)
  if (cachedAccessToken && cachedAccessToken.exp > now + 180) {
    return cachedAccessToken.token;
  }

  // Check DB cache (only if memory expired)
  const { data: row } = await supabaseAdmin
    .from("platform_settings")
    .select("value_json")
    .eq("key", "tradesafe_access_token")
    .maybeSingle();

  try {
    if (row?.value_json) {
      const { token, exp } = row.value_json as { token?: string; exp?: number };
      if (token && exp && exp > now + 60) {
        cachedAccessToken = { token, exp };
        return token;
      }
    }
  } catch {}

  // Fetch fresh token (only when truly expired)
  const authEndpoint = "https://auth.tradesafe.co.za/oauth/token";
  const clientId = Deno.env.get("TRADESAFE_CLIENT_ID");
  const clientSecret = Deno.env.get("TRADESAFE_CLIENT_SECRET");
  
  console.log("TradeSafe OAuth attempt:", {
    hasClientId: !!clientId,
    hasClientSecret: !!clientSecret,
    clientIdLength: clientId?.length ?? 0,
  });
  
  const resp = await fetch(authEndpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      grant_type: "client_credentials",
      client_id: clientId,
      client_secret: clientSecret,
      scope: "*",
    }),
  });

  if (!resp.ok) {
    const errorText = await resp.text();
    console.error("TradeSafe OAuth failed:", {
      status: resp.status,
      statusText: resp.statusText,
      body: errorText,
    });
    throw new Error(`Failed to get TradeSafe access token: ${resp.status} ${errorText}`);
  }
  const json = await resp.json();
  const exp = now + Number(json.expires_in || 300);
  const token = json.access_token as string;

  // Update DB and memory cache
  await supabaseAdmin
    .from("platform_settings")
    .upsert(
      { key: "tradesafe_access_token", value_json: { token, exp } },
      { onConflict: "key" }
    );

  cachedAccessToken = { token, exp };
  return token;
}

// GraphQL call with timeout (no retries)
async function gqlWithTimeout(
  accessToken: string,
  endpoint: string,
  query: string,
  timeoutMs: number,
  correlationId: string
): Promise<any> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const resp = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    const text = await resp.text();
    console.log(`[${correlationId}] TradeSafe HTTP ${resp.status}`);

    if (!resp.ok) {
      console.error(`[${correlationId}] TradeSafe HTTP error:`, text);
      throw new Error(`TradeSafe API error (HTTP ${resp.status})`);
    }

    let json: any;
    try {
      json = JSON.parse(text);
    } catch {
      console.error(`[${correlationId}] TradeSafe parse error:`, text);
      throw new Error("TradeSafe returned invalid JSON");
    }

    if (json.errors?.length) {
      console.error(`[${correlationId}] TradeSafe GraphQL errors:`, json.errors);
      
      // Parse validation errors for user-friendly messages
      const firstError = json.errors[0];
      const validationErrors = firstError?.extensions?.validation;
      
      if (validationErrors) {
        // Extract field-specific validation messages
        const fieldErrors = Object.entries(validationErrors)
          .map(([field, messages]: [string, any]) => {
            const fieldName = field.split('.').pop() || field;
            return `${fieldName}: ${Array.isArray(messages) ? messages.join(', ') : messages}`;
          })
          .join('; ');
        
        throw new Error(`Payment validation failed: ${fieldErrors}`);
      }
      
      throw new Error(firstError?.message || "Payment processor error. Please try again.");
    }

    return json.data;
  } catch (error) {
    clearTimeout(timeoutId);
    if (error instanceof Error && error.name === "AbortError") {
      console.error(`[${correlationId}] TradeSafe timeout after ${timeoutMs}ms`);
      throw new Error(`TradeSafe request timed out after ${timeoutMs}ms. Please try again.`);
    }
    throw error;
  }
}
