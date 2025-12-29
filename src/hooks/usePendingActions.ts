import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { CACHE_TASK } from "@/lib/cacheConfig";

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

      // For taskers: count tasks awaiting review or needing resubmission
      // @ts-ignore - Supabase type inference issue
      const taskerResult = await supabase
        .from('tasks')
        .select('id', { count: 'exact', head: true })
        .eq('tasker_id', user.id)
        .in('status', ['awaiting_review', 'amendment_requested', 'amendment_approved']);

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
    ...CACHE_TASK,
  });

  return pendingCount;
};
