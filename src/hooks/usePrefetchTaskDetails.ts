import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCallback, useRef } from "react";
import { queryKeys } from "@/lib/queryKeys";
import { CACHE_TASK, CACHE_FINANCIAL, CACHE_PROFILE } from "@/lib/cacheConfig";

export const usePrefetchTaskDetails = () => {
  const queryClient = useQueryClient();
  const prefetchedTasks = useRef<Set<string>>(new Set());

  const prefetchTask = useCallback(async (taskId: string) => {
    // Avoid duplicate prefetches
    if (prefetchedTasks.current.has(taskId)) return;
    prefetchedTasks.current.add(taskId);

    // Prefetch task details
    queryClient.prefetchQuery({
      queryKey: queryKeys.tasks.detail(taskId),
      queryFn: async () => {
        const { data, error } = await supabase
          .from('tasks')
          .select(`
            *,
            profiles:client_id (
              first_name,
              last_name,
              avatar_url,
              rating,
              total_reviews
            )
          `)
          .eq('id', taskId)
          .single();

        if (error) throw error;
        return data;
      },
      staleTime: CACHE_TASK.staleTime,
    });

    // Prefetch bids using RPC for consistency
    queryClient.prefetchQuery({
      queryKey: queryKeys.bids.byTask(taskId),
      queryFn: async () => {
        const { data, error } = await supabase.rpc('get_task_bids', {
          task_uuid: taskId
        });
        if (error) throw error;

        // Store bids in the same shape expected by UI components (nested profiles)
        return (data || []).map((bid: any) => ({
          id: bid.id,
          task_id: bid.task_id,
          tasker_id: bid.tasker_id,
          amount: bid.amount,
          message: bid.message,
          eta_days: bid.eta_days,
          status: bid.status,
          created_at: bid.created_at,
          updated_at: bid.updated_at,
          attachments: bid.attachments,
          profiles: {
            first_name: bid.first_name,
            last_name: bid.last_name,
            avatar_url: bid.avatar_url,
            rating: bid.rating,
            total_reviews: bid.total_reviews,
            kyc_status: bid.kyc_status,
          },
        }));
      },
      staleTime: CACHE_TASK.staleTime,
    });

    // Prefetch escrow details
    queryClient.prefetchQuery({
      queryKey: queryKeys.escrow.byTask(taskId),
      queryFn: async () => {
        const { data, error } = await supabase
          .from('escrows')
          .select('*')
          .eq('ref_type', 'task')
          .eq('ref_id', taskId)
          .maybeSingle();

        if (error) throw error;
        return data;
      },
      staleTime: CACHE_FINANCIAL.staleTime,
    });
  }, [queryClient]);

  // For hover-based prefetching with delay
  const prefetchOnHover = useCallback((taskId: string) => {
    let timeoutId: NodeJS.Timeout;
    
    return {
      onMouseEnter: () => {
        timeoutId = setTimeout(() => prefetchTask(taskId), 200);
      },
      onMouseLeave: () => {
        clearTimeout(timeoutId);
      },
    };
  }, [prefetchTask]);

  return { prefetchTask, prefetchOnHover };
};

// Prefetch profile data for tasker pages
export const usePrefetchTaskerProfile = () => {
  const queryClient = useQueryClient();
  const prefetchedTaskers = useRef<Set<string>>(new Set());

  const prefetchTasker = useCallback(async (taskerId: string) => {
    if (prefetchedTaskers.current.has(taskerId)) return;
    prefetchedTaskers.current.add(taskerId);

    queryClient.prefetchQuery({
      queryKey: queryKeys.tasker.details(taskerId),
      queryFn: async () => {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('user_id', taskerId)
          .single();

        if (error) throw error;
        return data;
      },
      staleTime: CACHE_PROFILE.staleTime,
    });
  }, [queryClient]);

  const prefetchOnHover = useCallback((taskerId: string) => {
    let timeoutId: NodeJS.Timeout;
    
    return {
      onMouseEnter: () => {
        timeoutId = setTimeout(() => prefetchTasker(taskerId), 200);
      },
      onMouseLeave: () => {
        clearTimeout(timeoutId);
      },
    };
  }, [prefetchTasker]);

  return { prefetchTasker, prefetchOnHover };
};
