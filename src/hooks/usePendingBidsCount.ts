import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { CACHE_TASK } from '@/lib/cacheConfig';

export const usePendingBidsCount = (userId: string | undefined) => {
  return useQuery({
    queryKey: ['pending-bids-count', userId],
    queryFn: async () => {
      if (!userId) return 0;

      const { count, error } = await supabase
        .from('bids')
        .select('*', { count: 'exact', head: true })
        .eq('tasker_id', userId)
        .eq('status', 'pending');

      if (error) throw error;
      return count || 0;
    },
    enabled: !!userId,
    ...CACHE_TASK,
  });
};
