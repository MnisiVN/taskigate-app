import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCallback, useRef } from "react";

export const usePrefetchTaskDetails = () => {
  const queryClient = useQueryClient();
  const prefetchedTasks = useRef<Set<string>>(new Set());

  const prefetchTask = useCallback(async (taskId: string) => {
    // Avoid duplicate prefetches
    if (prefetchedTasks.current.has(taskId)) return;
    prefetchedTasks.current.add(taskId);

    // Prefetch task details
    queryClient.prefetchQuery({
      queryKey: ['tasks', taskId],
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
      staleTime: 2 * 60 * 1000, // 2 minutes
    });

    // Prefetch bids using RPC for consistency
    queryClient.prefetchQuery({
      queryKey: ['bids', taskId],
      queryFn: async () => {
        const { data, error } = await supabase.rpc('get_task_bids', {
          task_uuid: taskId
        });
        if (error) throw error;
        return data;
      },
      staleTime: 1 * 60 * 1000, // 1 minute
    });

    // Prefetch escrow details
    queryClient.prefetchQuery({
      queryKey: ['escrow', taskId],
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
      staleTime: 2 * 60 * 1000, // 2 minutes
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
      queryKey: ['tasker-details', taskerId],
      queryFn: async () => {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('user_id', taskerId)
          .single();

        if (error) throw error;
        return data;
      },
      staleTime: 5 * 60 * 1000, // 5 minutes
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
