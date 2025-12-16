import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";

export const usePendingActions = (): number => {
  const { user } = useAuth();

  const fetchPendingActions = async (): Promise<number> => {
    if (!user) return 0;

    try {
      let total = 0;

      // Count tasks needing attention - client tasks with pending bids
      // @ts-ignore - Supabase type inference issue
      const clientResult = await supabase
        .from('tasks')
        .select('id')
        .eq('client_id', user.id)
        .eq('status', 'open');

      if (clientResult.data) {
        for (const task of clientResult.data) {
          // @ts-ignore - Supabase type inference issue
          const bidsResult = await supabase
            .from('bids')
            .select('id', { count: 'exact', head: true })
            .eq('task_id', task.id)
            .eq('status', 'pending');
          if (!bidsResult.error && (bidsResult.count || 0) > 0) total++;
        }
      }

      // For taskers: count tasks awaiting review
      // @ts-ignore - Supabase type inference issue
      const taskerResult = await supabase
        .from('tasks')
        .select('id', { count: 'exact', head: true })
        .eq('tasker_id', user.id)
        .in('status', ['awaiting_review', 'amendment_requested']);

      total += taskerResult.count || 0;
      return total;
    } catch (error) {
      console.error('Error fetching pending actions:', error);
      return 0;
    }
  };

  const { data: pendingCount = 0 } = useQuery({
    queryKey: ['badge', 'pending-actions', user?.id],
    queryFn: fetchPendingActions,
    enabled: !!user,
    staleTime: 60 * 1000, // 1 minute - balance between freshness and performance
    gcTime: 5 * 60 * 1000, // 5 minutes
  });

  return pendingCount;
};
