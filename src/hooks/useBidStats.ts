import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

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
    staleTime: 1 * 60 * 1000, // 1 minute (bids change frequently)
    gcTime: 5 * 60 * 1000, // 5 minutes
  });
};
