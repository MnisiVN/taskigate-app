import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { tradeSafeClient } from '@/lib/tradeSafeClient';
import { useAuth } from '@/contexts/AuthContext';
import { parseISO, isWithinInterval, startOfMonth, endOfMonth, subMonths } from 'date-fns';
import { queryKeys } from '@/lib/queryKeys';

export const useTradeSafeMonthlyEarnings = () => {
  const { user } = useAuth();

  const { data, isLoading: loading, error: queryError } = useQuery({
    queryKey: queryKeys.tradeSafe.monthlyEarnings(user?.id || ''),
    queryFn: async () => {
      // Get user's TradeSafe token ID from profile
      const { data: profile } = await supabase
        .from('profiles')
        .select('tradesafe_token_id')
        .eq('user_id', user!.id)
        .single();

      if (!profile?.tradesafe_token_id) {
        return { monthlyEarnings: 0, previousMonthEarnings: 0 };
      }

      // Fetch statement entries (max 100 per API limit)
      const statement = await tradeSafeClient.getStatement(profile.tradesafe_token_id, 100);
      
      const now = new Date();
      
      // This month: 1st of current month to now
      const thisMonthStart = startOfMonth(now);
      const thisMonthEnd = now;
      
      // Previous month: 1st of last month to end of last month
      const prevMonthStart = startOfMonth(subMonths(now, 1));
      const prevMonthEnd = endOfMonth(subMonths(now, 1));
      
      let thisMonthTotal = 0;
      let lastMonthTotal = 0;
      
      for (const entry of statement) {
        // Only count credit/release entries (money coming in)
        if (entry.type === 'CREDIT' || entry.type === 'RELEASE' || entry.type === 'PAYOUT') {
          const entryDate = parseISO(entry.createdAt || entry.date);
          
          if (isWithinInterval(entryDate, { start: thisMonthStart, end: thisMonthEnd })) {
            thisMonthTotal += Math.abs(entry.amount);
          } else if (isWithinInterval(entryDate, { start: prevMonthStart, end: prevMonthEnd })) {
            lastMonthTotal += Math.abs(entry.amount);
          }
        }
      }
      
      return { monthlyEarnings: thisMonthTotal, previousMonthEarnings: lastMonthTotal };
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 15 * 60 * 1000, // 15 minutes
  });

  const monthlyEarnings = data?.monthlyEarnings ?? 0;
  const previousMonthEarnings = data?.previousMonthEarnings ?? 0;
  
  // Calculate trend percentage
  const earningsTrend = previousMonthEarnings > 0 
    ? ((monthlyEarnings - previousMonthEarnings) / previousMonthEarnings) * 100 
    : 0;

  const error = queryError ? (queryError instanceof Error ? queryError.message : 'Failed to fetch monthly earnings') : null;

  return { monthlyEarnings, previousMonthEarnings, earningsTrend, loading, error };
};
