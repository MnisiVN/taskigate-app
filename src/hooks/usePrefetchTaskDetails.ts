import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useRef } from "react";

export const usePrefetchTaskDetails = (taskId: string, enabled: boolean = true) => {
  const queryClient = useQueryClient();
  const hasPrefetched = useRef(false);

  useEffect(() => {
    if (!enabled || hasPrefetched.current) return;

    const prefetchData = async () => {
      // Prefetch bids
      queryClient.prefetchQuery({
        queryKey: ['bids', taskId],
        queryFn: async () => {
          const { data, error } = await supabase
            .from('bids')
            .select(`
              *,
              tasker:profiles!bids_tasker_id_fkey(
                first_name,
                last_name,
                avatar_url,
                rating,
                total_reviews
              )
            `)
            .eq('task_id', taskId)
            .order('created_at', { ascending: false });

          if (error) throw error;
          return data;
        },
        staleTime: 30000, // 30 seconds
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
        staleTime: 30000, // 30 seconds
      });

      hasPrefetched.current = true;
    };

    prefetchData();
  }, [taskId, enabled, queryClient]);
};
