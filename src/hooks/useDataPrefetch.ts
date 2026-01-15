import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { setDbImageCache, setDbSubcategoryImageCache } from '@/lib/categoryImages';

// Define data prefetch functions for each route
const createPrefetchers = (userId: string | undefined, queryClient: ReturnType<typeof useQueryClient>) => ({
  // Discover page data
  '/discover': async () => {
    // Prefetch open tasks
    queryClient.prefetchQuery({
      queryKey: ['tasks', { status: 'open' }],
      queryFn: async () => {
        const { data } = await supabase
          .from('tasks')
          .select('id, title, description, budget, status, location, is_urgent, created_at, category_slug, attachments, client_id')
          .eq('status', 'open')
          .order('created_at', { ascending: false })
          .limit(20);
        return data;
      },
      staleTime: 2 * 60 * 1000,
    });

    // Prefetch categories and populate image cache
    queryClient.prefetchQuery({
      queryKey: ['service-categories'],
      queryFn: async () => {
        const { data } = await supabase
          .from('service_categories')
          .select('*')
          .eq('is_active', true)
          .order('sort_order');
        
        // Populate category image cache (add cache-buster so the browser fetches latest)
        if (data) {
          const cache: Record<string, string> = {};
          data.forEach((cat: any) => {
            if (cat.image_url) {
              const sep = String(cat.image_url).includes("?") ? "&" : "?";
              cache[cat.slug] = `${cat.image_url}${sep}v=${encodeURIComponent(cat.updated_at ?? "")}`;
            }
          });
          setDbImageCache(cache);
        }
        
        return data;
      },
      staleTime: 10 * 60 * 1000,
    });

    // Prefetch subcategories and populate image cache
    queryClient.prefetchQuery({
      queryKey: ['service-subcategories', undefined],
      queryFn: async () => {
        const { data } = await supabase
          .from('service_subcategories')
          .select('*')
          .eq('is_active', true)
          .order('name');
        
        // Populate subcategory image cache (add cache-buster so the browser fetches latest)
        if (data) {
          const cache: Record<string, string> = {};
          data.forEach((sub: any) => {
            if (sub.image_url) {
              const sep = String(sub.image_url).includes("?") ? "&" : "?";
              cache[sub.slug] = `${sub.image_url}${sep}v=${encodeURIComponent(sub.updated_at ?? "")}`;
            }
          });
          setDbSubcategoryImageCache(cache);
        }
        
        return data;
      },
      staleTime: 10 * 60 * 1000,
    });
  },

  // My Tasks page data - REMOVED: prefetching with wrong data shape poisoned the cache
  // The useMyTasks hook returns a complex object structure, not a simple array.
  // Let the actual hook handle fetching to ensure correct cache shape.

  // Tasker My Tasks page data - REMOVED: same reason as above
  // Both client and tasker use useMyTasks which returns the same structured object.

  // Messages page data
  '/messages': async () => {
    if (!userId) return;
    queryClient.prefetchQuery({
      queryKey: ['conversations', userId],
      queryFn: async () => {
        const { data } = await supabase
          .from('messages')
          .select('thread_id, thread_type, body, created_at, sender_id, read_at')
          .or(`sender_id.eq.${userId}`)
          .order('created_at', { ascending: false })
          .limit(50);
        return data;
      },
      staleTime: 30 * 1000,
    });
  },

  // Notifications page data
  '/notifications': async () => {
    if (!userId) return;
    queryClient.prefetchQuery({
      queryKey: ['notifications', userId],
      queryFn: async () => {
        const { data } = await supabase
          .from('notifications')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(30);
        return data;
      },
      staleTime: 30 * 1000,
    });
  },

  // Wallet page data
  '/wallet': async () => {
    if (!userId) return;
    queryClient.prefetchQuery({
      queryKey: ['wallet', userId],
      queryFn: async () => {
        const { data } = await supabase
          .from('wallets')
          .select('*')
          .eq('user_id', userId)
          .single();
        return data;
      },
      staleTime: 60 * 1000,
    });
  },

  // Transactions page data
  '/transactions': async () => {
    if (!userId) return;
    queryClient.prefetchQuery({
      queryKey: ['transactions', userId],
      queryFn: async () => {
        const { data: wallet } = await supabase
          .from('wallets')
          .select('id')
          .eq('user_id', userId)
          .single();
        
        if (!wallet) return [];
        
        const { data } = await supabase
          .from('wallet_ledger')
          .select('*')
          .eq('wallet_id', wallet.id)
          .order('created_at', { ascending: false })
          .limit(50);
        return data;
      },
      staleTime: 60 * 1000,
    });
  },

  // Profile page data
  '/profile-page': async () => {
    if (!userId) return;
    queryClient.prefetchQuery({
      queryKey: ['profile', userId],
      queryFn: async () => {
        const { data } = await supabase
          .from('profiles')
          .select('*')
          .eq('user_id', userId)
          .single();
        return data;
      },
      staleTime: 5 * 60 * 1000,
    });
  },

  // Categories page data
  '/categories': async () => {
    queryClient.prefetchQuery({
      queryKey: ['service-categories'],
      queryFn: async () => {
        const { data } = await supabase
          .from('service_categories')
          .select('*')
          .eq('is_active', true)
          .order('sort_order');
        return data;
      },
      staleTime: 10 * 60 * 1000,
    });
  },

  // Leaderboard page data
  '/leaderboard': async () => {
    queryClient.prefetchQuery({
      queryKey: ['leaderboard', 'week'],
      queryFn: async () => {
        const { data } = await supabase.rpc('get_leaderboard', {
          time_period: 'week',
          limit_count: 20,
        });
        return data;
      },
      staleTime: 5 * 60 * 1000,
    });
  },

  // Reviews page data
  '/reviews': async () => {
    if (!userId) return;
    queryClient.prefetchQuery({
      queryKey: ['pending-reviews', userId],
      queryFn: async () => {
        const { data } = await supabase
          .from('tasks')
          .select(`
            id, title, budget, created_at,
            bids!fk_tasks_accepted_bid!inner (
              tasker_id,
              profiles:tasker_id (first_name, last_name, avatar_url)
            )
          `)
          .eq('client_id', userId)
          .eq('status', 'completed')
          .limit(20);
        return data;
      },
      staleTime: 2 * 60 * 1000,
    });
  },

  // Favorites page data
  '/favorites': async () => {
    if (!userId) return;
    queryClient.prefetchQuery({
      queryKey: ['favorite-taskers', userId],
      queryFn: async () => {
        // This would fetch from a favorites table if it exists
        return [];
      },
      staleTime: 5 * 60 * 1000,
    });
  },
});

// Navigation patterns for data prefetching
// Note: /my-tasks and /tasker-my-tasks are intentionally NOT prefetched here
// because useMyTasks returns a complex structured object that can't be easily prefetched
const dataPrefetchPatterns: Record<string, string[]> = {
  '/': ['/discover', '/messages', '/notifications'],
  '/tasker': ['/discover', '/messages', '/wallet', '/notifications'],
  '/discover': ['/messages', '/notifications'],
  '/my-tasks': ['/messages', '/notifications'],
  '/tasker-my-tasks': ['/messages', '/wallet', '/notifications'],
  '/profile-page': ['/wallet', '/transactions', '/notifications'],
  '/wallet': ['/transactions'],
  '/messages': ['/notifications'],
};

// Cache for already prefetched data routes
const prefetchedDataRoutes = new Set<string>();

export function useDataPrefetch() {
  const location = useLocation();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const initialPrefetchDone = useRef(false);

  // Memoize prefetchers to avoid recreating on every render
  const prefetchers = useMemo(
    () => createPrefetchers(user?.id, queryClient),
    [user?.id, queryClient]
  );

  const prefetchDataForRoute = useCallback(async (route: string) => {
    // Skip if already prefetched recently
    const cacheKey = `${route}-${user?.id || 'anon'}`;
    if (prefetchedDataRoutes.has(cacheKey)) return;

    const prefetcher = prefetchers[route as keyof typeof prefetchers];
    if (prefetcher) {
      prefetchedDataRoutes.add(cacheKey);
      try {
        await prefetcher();
      } catch (error) {
        console.error(`Error prefetching data for ${route}:`, error);
        // Allow retry on error
        prefetchedDataRoutes.delete(cacheKey);
      }
    }
  }, [prefetchers, user?.id]);

  const prefetchDataForRoutes = useCallback((routes: string[]) => {
    routes.forEach(route => prefetchDataForRoute(route));
  }, [prefetchDataForRoute]);

  // Immediately prefetch category/subcategory images on app mount
  useEffect(() => {
    if (!initialPrefetchDone.current) {
      initialPrefetchDone.current = true;
      // Prefetch discover data immediately to populate image caches
      prefetchDataForRoute('/discover');
    }
  }, [prefetchDataForRoute]);

  // Auto-prefetch data based on current location
  useEffect(() => {
    const currentPath = location.pathname;
    
    // Find matching pattern
    let patternKey = currentPath;
    if (currentPath.startsWith('/task/')) patternKey = '/task';
    else if (currentPath.startsWith('/bid/')) patternKey = '/bid';
    
    const likelyRoutes = dataPrefetchPatterns[patternKey];
    
    if (likelyRoutes) {
      // Delay data prefetching to not interfere with current page
      const timeoutId = setTimeout(() => {
        prefetchDataForRoutes(likelyRoutes);
      }, 2000);

      return () => clearTimeout(timeoutId);
    }
  }, [location.pathname, prefetchDataForRoutes]);

  // Clear cache periodically (every 5 minutes)
  useEffect(() => {
    const intervalId = setInterval(() => {
      prefetchedDataRoutes.clear();
    }, 5 * 60 * 1000);

    return () => clearInterval(intervalId);
  }, []);

  return { prefetchDataForRoute, prefetchDataForRoutes };
}

// Hook for prefetching task detail data
export function usePrefetchTaskData() {
  const queryClient = useQueryClient();

  const prefetchTask = useCallback(async (taskId: string) => {
    queryClient.prefetchQuery({
      queryKey: ['tasks', taskId],
      queryFn: async () => {
        const { data } = await supabase
          .from('tasks')
          .select(`
            *,
            profiles:client_id (first_name, last_name, avatar_url, rating, total_reviews),
            bids (id, amount, status, tasker_id, message, eta_days, created_at)
          `)
          .eq('id', taskId)
          .single();
        return data;
      },
      staleTime: 60 * 1000,
    });
  }, [queryClient]);

  return { prefetchTask };
}

// Hook for prefetching on hover (for task cards, etc.)
export function useHoverPrefetch(taskId?: string) {
  const { prefetchTask } = usePrefetchTaskData();
  const prefetchedRef = useRef(false);

  const onMouseEnter = useCallback(() => {
    if (taskId && !prefetchedRef.current) {
      prefetchedRef.current = true;
      prefetchTask(taskId);
    }
  }, [taskId, prefetchTask]);

  return { onMouseEnter };
}
