import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Type declaration for EdgeRuntime background tasks
declare const EdgeRuntime: { waitUntil(promise: Promise<unknown>): void };

// Module-level admin client (service role only for writes)
const supabaseAdmin = createClient(
  Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
  { auth: { persistSession: false, autoRefreshToken: false } }
);

// Module-level caches
let cachedAccessToken: { token: string; exp: number } | null = null;

// ============= Circuit Breaker =============
enum CircuitState {
  CLOSED = 'CLOSED',     // Normal operation
  OPEN = 'OPEN',         // Failing fast
  HALF_OPEN = 'HALF_OPEN' // Testing recovery
}

interface CircuitBreakerConfig {
  failureThreshold: number;
  successThreshold: number;
  timeout: number;
  monitoringPeriod: number;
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
      timeout: config.timeout ?? 60000,
      monitoringPeriod: config.monitoringPeriod ?? 120000,
    };
  }

  async execute<T>(operation: () => Promise<T>, correlationId: string): Promise<T> {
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
  failureThreshold: 5,
  successThreshold: 2,
  timeout: 60000,
  monitoringPeriod: 120000
});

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

    // 1. Auth (decode JWT locally)
    const authStart = Date.now();
    const userId = decodeJWT(req.headers.get("Authorization"));
    timings.auth = Date.now() - authStart;
    
    if (!userId) {
      console.error(`[${correlationId}] Auth failed: invalid JWT`);
      return json({ 
        error: "Authentication required", 
        message: "Please log in to start tasks",
        correlationId 
      }, 401);
    }

    // 2. Get taskId
    const body = await req.json().catch(() => ({}));
    const taskId = body?.taskId ?? null;
    if (!taskId) {
      return json({ 
        error: "Invalid request", 
        message: "Task ID is required",
        correlationId 
      }, 400);
    }

    console.log(`[${correlationId}] Tasker ${userId} starting task ${taskId}`);

    // 3. Load task + bid + escrow in parallel (separate queries)
    const loadStart = Date.now();
    const [taskResult, escrowResult] = await Promise.all([
      supabase
        .from("tasks")
        .select("id, status, client_id, title, accepted_bid_id")
        .eq("id", taskId)
        .single(),
      supabase
        .from("escrows")
        .select("id, status, provider_ref")
        .eq("ref_type", "task")
        .eq("ref_id", taskId)
        .maybeSingle()
    ]);

    const { data: taskData, error: taskError } = taskResult;
    const { data: escrowData } = escrowResult;

    if (taskError || !taskData) {
      console.error(`[${correlationId}] Task not found:`, taskError);
      return json({ 
        error: "Task not found", 
        message: "This task may have been removed or cancelled",
        correlationId 
      }, 404);
    }

    // Fetch bid if there's an accepted bid
    let bid = null;
    if (taskData.accepted_bid_id) {
      const { data: bidData } = await supabase
        .from("bids")
        .select("id, tasker_id")
        .eq("id", taskData.accepted_bid_id)
        .single();
      bid = bidData;
    }

    const escrow = escrowData;
    timings.load = Date.now() - loadStart;

    // 4. Validations
    if (!bid) {
      console.error(`[${correlationId}] Task ${taskId} has no accepted bid`);
      return json({ 
        error: "No accepted bid", 
        message: "This task doesn't have an accepted bid yet",
        correlationId 
      }, 400);
    }

    if (bid.tasker_id !== userId) {
      console.error(`[${correlationId}] User ${userId} is not assigned tasker for task ${taskId}`);
      return json({ 
        error: "Unauthorized", 
        message: "You are not assigned to this task",
        correlationId 
      }, 403);
    }

    // Task must be in 'assigned_funded' status (or legacy 'funded'/'assigned' with funded escrow)
    const validTaskStatuses = ['assigned_funded', 'funded', 'assigned'];
    if (!validTaskStatuses.includes(taskData.status)) {
      console.error(`[${correlationId}] Task ${taskId} status is ${taskData.status}, not a valid starting status`);
      return json({ 
        error: "Invalid task status", 
        message: `Task must be funded before starting. Current status: ${taskData.status}`,
        correlationId 
      }, 400);
    }

    if (!escrow) {
      console.error(`[${correlationId}] No escrow found for task ${taskId}`);
      return json({ 
        error: "Escrow not found", 
        message: "Payment escrow not found for this task",
        correlationId 
      }, 404);
    }

    // Escrow must be 'escrow_funded' or 'in_progress' (if already started via webhook)
    const validEscrowStatuses = ['escrow_funded', 'in_progress'];
    if (!validEscrowStatuses.includes(escrow.status)) {
      console.error(`[${correlationId}] Escrow ${escrow.id} status is ${escrow.status}, not a valid starting status`);
      return json({ 
        error: "Payment not funded", 
        message: `Payment must be completed before starting. Escrow status: ${escrow.status}`,
        correlationId 
      }, 400);
    }

    // 5. Update task AND escrow status immediately (use admin for bypass RLS write)
    const updateStart = Date.now();
    const [taskUpdateResult, escrowUpdateResult] = await Promise.all([
      supabaseAdmin
        .from("tasks")
        .update({ status: "in_progress" })
        .eq("id", taskId),
      supabaseAdmin
        .from("escrows")
        .update({ status: "in_progress" })
        .eq("id", escrow.id)
    ]);

    if (taskUpdateResult.error) {
      console.error(`[${correlationId}] Failed to update task status:`, taskUpdateResult.error);
      return json({ 
        error: "Update failed", 
        message: "Failed to update task status. Please try again.",
        correlationId 
      }, 500);
    }

    if (escrowUpdateResult.error) {
      console.warn(`[${correlationId}] Failed to update escrow status (non-blocking):`, escrowUpdateResult.error);
    }

    timings.update = Date.now() - updateStart;
    timings.total = Date.now() - startTime;

    console.log(`[${correlationId}] ✅ Task ${taskId} and escrow ${escrow.id} updated to in_progress. Timings:`, timings);

    // Alert on slow operations
    if (timings.total > 500) {
      console.warn(`[${correlationId}] ⚠️ SLOW TOTAL: ${timings.total}ms > 500ms`);
    }
    if (timings.load > 200) {
      console.warn(`[${correlationId}] ⚠️ SLOW LOAD: ${timings.load}ms > 200ms`);
    }
    if (timings.update > 150) {
      console.warn(`[${correlationId}] ⚠️ SLOW UPDATE: ${timings.update}ms > 150ms`);
    }

    // 6. Background TradeSafe notification (non-blocking, wrapped with circuit breaker)
    EdgeRuntime.waitUntil((async () => {
      try {
        console.log(`[${correlationId}] 🚀 [bg] Notifying TradeSafe of delivery start...`);
        const bgStart = Date.now();
        
        // Wrapped with circuit breaker
        await tradeSafeCircuitBreaker.execute(async () => {
          const accessToken = await getCachedAccessToken();
          const allocation = await getTransactionAllocation(accessToken, escrow.provider_ref, correlationId);
          
          if (allocation?.id) {
            const startResult = await startDelivery(accessToken, allocation.id, correlationId);
            if (startResult.success) {
              console.log(`[${correlationId}] ✅ [bg] TradeSafe delivery started in ${Date.now() - bgStart}ms`);
            } else {
              console.error(`[${correlationId}] ⚠️ [bg] Failed to start delivery:`, startResult.error);
            }
          } else {
            console.error(`[${correlationId}] ⚠️ [bg] No allocation ID found`);
          }
        }, correlationId);
        
      } catch (tsError) {
        console.error(`[${correlationId}] ⚠️ [bg] TradeSafe integration error (non-blocking):`, tsError);
        // Don't fail the request - this is background work
      }
    })());

    // 7. Return success immediately
    return json({
      success: true,
      message: "Task started successfully",
      taskId,
      timings,
      correlationId,
    });

  } catch (error) {
    timings.total = Date.now() - startTime;
    console.error(`[${correlationId}] Error:`, error);
    
    const msg = error instanceof Error ? error.message : "An unexpected error occurred";
    
    // Circuit breaker error
    if (msg.includes("temporarily unavailable") || msg.includes("retry in")) {
      return json({ 
        error: "Service unavailable",
        message: msg,
        timings, 
        correlationId,
        circuitBreakerState: tradeSafeCircuitBreaker.getState(),
        retryable: true
      }, 503);
    }
    
    // Timeout/network errors
    if (msg.includes("timeout") || msg.includes("network") || msg.includes("fetch")) {
      return json({ 
        error: "Connection error",
        message: "Unable to connect. Please check your connection and try again.",
        timings,
        correlationId,
        retryable: true
      }, 504);
    }
    
    // Generic error
    return json({ 
      error: "Failed to start task",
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

// Cache access token (1 hour TTL)
async function getCachedAccessToken(): Promise<string> {
  const now = Date.now();
  if (cachedAccessToken && cachedAccessToken.exp > now) {
    return cachedAccessToken.token;
  }

  const token = await getTradeSafeAccessToken();
  cachedAccessToken = { token, exp: now + 3600000 }; // Cache for 1 hour
  return token;
}

async function getTradeSafeAccessToken(): Promise<string> {
  const clientId = Deno.env.get("TRADESAFE_CLIENT_ID");
  const clientSecret = Deno.env.get("TRADESAFE_CLIENT_SECRET");
  const authEndpoint = "https://auth.tradesafe.co.za/oauth/token";

  const response = await fetch(authEndpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      grant_type: "client_credentials",
      client_id: clientId,
      client_secret: clientSecret,
    }),
  });

  if (!response.ok) {
    throw new Error(`Failed to get TradeSafe access token: ${response.statusText}`);
  }

  const data = await response.json();
  return data.access_token;
}

async function getTransactionAllocation(
  accessToken: string, 
  transactionId: string,
  correlationId: string
): Promise<{ id: string; state?: string } | null> {
  const isProduction = (Deno.env.get("TRADESAFE_ENVIRONMENT") || "production") === "production";
  const graphqlEndpoint = isProduction 
    ? "https://api.tradesafe.co.za/graphql" 
    : "https://api-developer.tradesafe.dev/graphql";

  const graphqlQuery = {
    query: `
      query getTransaction($id: ID!) {
        transaction(id: $id) {
          id
          allocations {
            id
            state
          }
        }
      }
    `,
    variables: { id: transactionId }
  };

  const response = await fetch(graphqlEndpoint, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(graphqlQuery)
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error(`[${correlationId}] TradeSafe get transaction error:`, errorText);
    return null;
  }

  const result = await response.json();
  
  if (result.errors) {
    console.error(`[${correlationId}] GraphQL errors:`, result.errors);
    return null;
  }

  const allocations = result.data?.transaction?.allocations;
  if (!allocations || allocations.length === 0) {
    console.error(`[${correlationId}] No allocations found for transaction`);
    return null;
  }

  return { id: allocations[0].id, state: allocations[0].state };
}

async function startDelivery(
  accessToken: string, 
  allocationId: string,
  correlationId: string
): Promise<{ success: boolean; error?: string }> {
  const isProduction = (Deno.env.get("TRADESAFE_ENVIRONMENT") || "production") === "production";
  const graphqlEndpoint = isProduction 
    ? "https://api.tradesafe.co.za/graphql" 
    : "https://api-developer.tradesafe.dev/graphql";

  const graphqlQuery = {
    query: `
      mutation allocationStartDelivery($id: ID!) {
        allocationStartDelivery(id: $id) {
          id
          state
        }
      }
    `,
    variables: { id: allocationId }
  };

  const response = await fetch(graphqlEndpoint, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(graphqlQuery)
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error(`[${correlationId}] TradeSafe start delivery error:`, errorText);
    return { success: false, error: errorText };
  }

  const result = await response.json();
  
  if (result.errors) {
    const messages = Array.isArray(result.errors) ? result.errors.map((e: any) => e.message).join('; ') : String(result.errors);
    if (messages.toLowerCase().includes('you cannot initiate this allocation')) {
      console.warn(`[${correlationId}] ⚠️ Allocation start not permitted. Skipping.`);
      return { success: false, error: messages };
    }
    console.error(`[${correlationId}] GraphQL errors:`, result.errors);
    return { success: false, error: JSON.stringify(result.errors) };
  }

  console.log(`[${correlationId}] ✅ Allocation start delivery result:`, result.data);
  return { success: true };
}
