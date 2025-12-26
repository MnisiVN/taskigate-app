import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { tradeSafeClient } from '@/lib/tradeSafeClient';
import { parseISO, subDays, isAfter } from 'date-fns';
import { CACHE_FINANCIAL_LONG } from '@/lib/cacheConfig';
import { queryKeys } from '@/lib/queryKeys';

/**
 * Fetch 90-day earnings from TradeSafe for tier calculation.
 * This is the single source of truth for tier-based platform fees.
 */
export const useTradeSafe90DayEarnings = (userId: string | undefined) => {
  return useQuery({
    queryKey: queryKeys.tradeSafe.ninetyDayEarnings(userId || ''),
    queryFn: async (): Promise<number> => {
      if (!userId) return 0;

      // Get user's TradeSafe token ID from profile
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('tradesafe_token_id')
        .eq('user_id', userId)
        .single();

      if (profileError || !profile?.tradesafe_token_id) {
        console.log('No TradeSafe token found for user:', userId);
        return 0;
      }

      // Fetch statement entries (max 100 per API limit)
      const statement = await tradeSafeClient.getStatement(profile.tradesafe_token_id, 100);
      
      if (!statement || statement.length === 0) {
        return 0;
      }

      // Calculate 90-day window
      const now = new Date();
      const ninetyDaysAgo = subDays(now, 90);
      
      let totalEarnings = 0;
      
      for (const entry of statement) {
        // Only count credit/release/payout entries (money coming in)
        if (entry.type === 'CREDIT' || entry.type === 'RELEASE' || entry.type === 'PAYOUT') {
          const entryDate = parseISO(entry.createdAt || entry.date);
          
          // Check if within 90-day window
          if (isAfter(entryDate, ninetyDaysAgo)) {
            totalEarnings += Math.abs(entry.amount);
          }
        }
      }
      
      return totalEarnings;
    },
    enabled: !!userId,
    ...CACHE_FINANCIAL_LONG,
  });
};
