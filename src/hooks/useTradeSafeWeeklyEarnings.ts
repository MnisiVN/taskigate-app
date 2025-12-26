import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { tradeSafeClient } from '@/lib/tradeSafeClient';
import { useAuth } from '@/contexts/AuthContext';
import { parseISO, isWithinInterval, startOfWeek, endOfWeek, subWeeks } from 'date-fns';
import { queryKeys } from '@/lib/queryKeys';

export const useTradeSafeWeeklyEarnings = () => {
  const { user } = useAuth();

  const { data, isLoading: loading, error: queryError } = useQuery({
    queryKey: queryKeys.tradeSafe.weeklyEarnings(user?.id || ''),
    queryFn: async () => {
      // Get user's TradeSafe token ID from profile
      const { data: profile } = await supabase
        .from('profiles')
        .select('tradesafe_token_id')
        .eq('user_id', user!.id)
        .single();

      if (!profile?.tradesafe_token_id) {
        return { weeklyEarnings: 0, previousWeekEarnings: 0 };
      }

      // Fetch statement entries (last 100 to cover 2 weeks)
      const statement = await tradeSafeClient.getStatement(profile.tradesafe_token_id, 100);
      
      const now = new Date();
      
      // This week: Monday 00:00 to now
      const thisWeekStart = startOfWeek(now, { weekStartsOn: 1 });
      const thisWeekEnd = now;
      
      // Previous week: Last Monday 00:00 to last Sunday 23:59:59
      const prevWeekStart = startOfWeek(subWeeks(now, 1), { weekStartsOn: 1 });
      const prevWeekEnd = endOfWeek(subWeeks(now, 1), { weekStartsOn: 1 });
      
      let thisWeekTotal = 0;
      let lastWeekTotal = 0;
      
      for (const entry of statement) {
        // Only count credit/release entries (money coming in)
        if (entry.type === 'CREDIT' || entry.type === 'RELEASE' || entry.type === 'PAYOUT') {
          const entryDate = parseISO(entry.createdAt || entry.date);
          
          if (isWithinInterval(entryDate, { start: thisWeekStart, end: thisWeekEnd })) {
            thisWeekTotal += Math.abs(entry.amount);
          } else if (isWithinInterval(entryDate, { start: prevWeekStart, end: prevWeekEnd })) {
            lastWeekTotal += Math.abs(entry.amount);
          }
        }
      }
      
      return { weeklyEarnings: thisWeekTotal, previousWeekEarnings: lastWeekTotal };
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 15 * 60 * 1000, // 15 minutes
  });

  const weeklyEarnings = data?.weeklyEarnings ?? 0;
  const previousWeekEarnings = data?.previousWeekEarnings ?? 0;
  
  // Calculate trend percentage
  const earningsTrend = previousWeekEarnings > 0 
    ? ((weeklyEarnings - previousWeekEarnings) / previousWeekEarnings) * 100 
    : 0;

  const error = queryError ? (queryError instanceof Error ? queryError.message : 'Failed to fetch weekly earnings') : null;

  return { weeklyEarnings, previousWeekEarnings, earningsTrend, loading, error };
};
