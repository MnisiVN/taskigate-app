import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { CACHE_TASK } from '@/lib/cacheConfig';

interface BidStats {
  totalBids: number;
  averageBid: number;
}

export const useBidStats = (taskId: string | undefined) => {
  return useQuery({
    queryKey: ['bid-stats', taskId],
    queryFn: async (): Promise<BidStats> => {
      if (!taskId) {
        return { totalBids: 0, averageBid: 0 };
      }

      const { data: bidsData } = await supabase
        .from('bids')
        .select('amount')
        .eq('task_id', taskId);

      if (!bidsData || bidsData.length === 0) {
        return { totalBids: 0, averageBid: 0 };
      }

      const avg = bidsData.reduce((sum, bid) => sum + bid.amount, 0) / bidsData.length;

      return {
        totalBids: bidsData.length,
        averageBid: Math.round(avg),
      };
    },
    enabled: !!taskId,
    ...CACHE_TASK,
  });
};
