import { supabase } from "@/integrations/supabase/client";

// Request deduplication cache
const pendingRequests = new Map<string, Promise<any>>();

// Batch queue for profile lookups
const profileBatchQueue = new Map<string, (profile: any) => void>();
let profileBatchTimeout: NodeJS.Timeout | null = null;

// Batch queue for task lookups
const taskBatchQueue = new Map<string, (task: any) => void>();
let taskBatchTimeout: NodeJS.Timeout | null = null;

const BATCH_DELAY = 10; // ms to wait before executing batch

/**
 * Creates a cache key for request deduplication
 */
function createCacheKey(table: string, query: Record<string, any>): string {
  return `${table}:${JSON.stringify(query)}`;
}

/**
 * Deduplicates identical Supabase requests
 * If the same request is already in-flight, returns the existing promise
 */
export async function deduplicatedQuery<T>(
  cacheKey: string,
  queryFn: () => Promise<T>
): Promise<T> {
  // Check if request is already in-flight
  if (pendingRequests.has(cacheKey)) {
    return pendingRequests.get(cacheKey) as Promise<T>;
  }

  // Execute query and cache the promise
  const promise = queryFn().finally(() => {
    // Remove from cache after completion
    pendingRequests.delete(cacheKey);
  });

  pendingRequests.set(cacheKey, promise);
  return promise;
}

/**
 * Batch fetch profiles by user IDs
 * Collects requests within BATCH_DELAY ms and executes them together
 */
export function batchFetchProfile(userId: string): Promise<any> {
  return new Promise((resolve) => {
    profileBatchQueue.set(userId, resolve);

    if (profileBatchTimeout) {
      clearTimeout(profileBatchTimeout);
    }

    profileBatchTimeout = setTimeout(async () => {
      const userIds = Array.from(profileBatchQueue.keys());
      const resolvers = new Map(profileBatchQueue);
      profileBatchQueue.clear();
      profileBatchTimeout = null;

      if (userIds.length === 0) return;

      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("*")
          .in("user_id", userIds);

        if (error) {
          resolvers.forEach((resolver) => resolver(null));
          return;
        }

        // Resolve each request with its corresponding profile
        userIds.forEach((id) => {
          const profile = data?.find((p) => p.user_id === id) || null;
          resolvers.get(id)?.(profile);
        });
      } catch {
        resolvers.forEach((resolver) => resolver(null));
      }
    }, BATCH_DELAY);
  });
}

/**
 * Batch fetch tasks by IDs
 * Collects requests within BATCH_DELAY ms and executes them together
 */
export function batchFetchTask(taskId: string): Promise<any> {
  return new Promise((resolve) => {
    taskBatchQueue.set(taskId, resolve);

    if (taskBatchTimeout) {
      clearTimeout(taskBatchTimeout);
    }

    taskBatchTimeout = setTimeout(async () => {
      const taskIds = Array.from(taskBatchQueue.keys());
      const resolvers = new Map(taskBatchQueue);
      taskBatchQueue.clear();
      taskBatchTimeout = null;

      if (taskIds.length === 0) return;

      try {
        const { data, error } = await supabase
          .from("tasks")
          .select("*")
          .in("id", taskIds);

        if (error) {
          resolvers.forEach((resolver) => resolver(null));
          return;
        }

        // Resolve each request with its corresponding task
        taskIds.forEach((id) => {
          const task = data?.find((t) => t.id === id) || null;
          resolvers.get(id)?.(task);
        });
      } catch {
        resolvers.forEach((resolver) => resolver(null));
      }
    }, BATCH_DELAY);
  });
}

/**
 * Generic batch fetcher for any table with ID-based lookups
 */
const genericBatchQueues = new Map<string, Map<string, (item: any) => void>>();
const genericBatchTimeouts = new Map<string, NodeJS.Timeout>();

export function batchFetchById(
  table: string,
  id: string,
  idColumn: string = "id"
): Promise<any> {
  return new Promise((resolve) => {
    const queueKey = `${table}:${idColumn}`;
    
    if (!genericBatchQueues.has(queueKey)) {
      genericBatchQueues.set(queueKey, new Map());
    }
    
    const queue = genericBatchQueues.get(queueKey)!;
    queue.set(id, resolve);

    const existingTimeout = genericBatchTimeouts.get(queueKey);
    if (existingTimeout) {
      clearTimeout(existingTimeout);
    }

    const timeout = setTimeout(async () => {
      const ids = Array.from(queue.keys());
      const resolvers = new Map(queue);
      queue.clear();
      genericBatchTimeouts.delete(queueKey);

      if (ids.length === 0) return;

      try {
        const { data, error } = await supabase
          .from(table as any)
          .select("*")
          .in(idColumn, ids);

        if (error) {
          resolvers.forEach((resolver) => resolver(null));
          return;
        }

        ids.forEach((itemId) => {
          const item = data?.find((d: any) => d[idColumn] === itemId) || null;
          resolvers.get(itemId)?.(item);
        });
      } catch {
        resolvers.forEach((resolver) => resolver(null));
      }
    }, BATCH_DELAY);

    genericBatchTimeouts.set(queueKey, timeout);
  });
}

/**
 * Deduplicated select query wrapper
 */
export async function selectWithDedup(
  table: string,
  select: string,
  filters: Record<string, any> = {}
): Promise<{ data: any[] | null; error: any }> {
  const cacheKey = createCacheKey(table, { select, filters });

  return deduplicatedQuery(cacheKey, async () => {
    let query = supabase.from(table as any).select(select);

    // Apply filters
    Object.entries(filters).forEach(([key, value]) => {
      if (key === "eq" && typeof value === "object") {
        Object.entries(value).forEach(([col, val]) => {
          query = query.eq(col, val);
        });
      } else if (key === "in" && typeof value === "object") {
        Object.entries(value).forEach(([col, vals]) => {
          query = query.in(col, vals as any[]);
        });
      } else if (key === "order") {
        const { column, ascending } = value as { column: string; ascending: boolean };
        query = query.order(column, { ascending });
      } else if (key === "limit") {
        query = query.limit(value as number);
      }
    });

    const result = await query;
    return { data: result.data, error: result.error };
  });
}

/**
 * Clear all pending requests (useful for testing or cleanup)
 */
export function clearPendingRequests(): void {
  pendingRequests.clear();
  profileBatchQueue.clear();
  taskBatchQueue.clear();
  genericBatchQueues.clear();
  
  if (profileBatchTimeout) {
    clearTimeout(profileBatchTimeout);
    profileBatchTimeout = null;
  }
  if (taskBatchTimeout) {
    clearTimeout(taskBatchTimeout);
    taskBatchTimeout = null;
  }
  genericBatchTimeouts.forEach((timeout) => clearTimeout(timeout));
  genericBatchTimeouts.clear();
}
