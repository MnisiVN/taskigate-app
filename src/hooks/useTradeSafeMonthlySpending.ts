import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { tradeSafeClient } from "@/lib/tradeSafeClient";
import { startOfMonth, subMonths, endOfMonth, parseISO, isWithinInterval } from "date-fns";

export interface MonthlySpendingData {
  thisMonth: number;
  previousMonth: number;
  trend: 'up' | 'down' | 'same';
  trendPercent: number;
}

export const useTradeSafeMonthlySpending = (userId: string | undefined) => {
  return useQuery({
    queryKey: ["tradesafe-monthly-spending", userId],
    queryFn: async (): Promise<MonthlySpendingData | null> => {
      if (!userId) return null;

      // Get user's TradeSafe token
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("tradesafe_token_id")
        .eq("user_id", userId)
        .maybeSingle();

      if (profileError) {
        console.error("Error fetching profile:", profileError);
        return null;
      }

      if (!profile?.tradesafe_token_id) {
        return {
          thisMonth: 0,
          previousMonth: 0,
          trend: 'same',
          trendPercent: 0,
        };
      }

      // Fetch statement entries (max 100 per API limit)
      const statement = await tradeSafeClient.getStatement(profile.tradesafe_token_id, 100);
      
      const now = new Date();
      
      // This month: 1st of current month to now (calendar-based)
      const thisMonthStart = startOfMonth(now);
      const thisMonthEnd = now;
      
      // Previous month: 1st to end of previous month (full calendar month)
      const prevMonthStart = startOfMonth(subMonths(now, 1));
      const prevMonthEnd = endOfMonth(subMonths(now, 1));
      
      let thisMonthSpending = 0;
      let previousMonthSpending = 0;

      // Process statement entries - for clients, track deposits/payments out
      statement?.forEach((entry) => {
        const entryDate = parseISO(entry.createdAt);
        const amount = Math.abs(Number(entry.amount || 0));
        
        // For client spending, track 'DEPOSIT' type (money going into escrow)
        if (entry.type === 'DEPOSIT' && entry.status === 'PROCESSED') {
          // Check if in current month
          if (isWithinInterval(entryDate, { start: thisMonthStart, end: thisMonthEnd })) {
            thisMonthSpending += amount;
          }
          
          // Check if in previous month
          if (isWithinInterval(entryDate, { start: prevMonthStart, end: prevMonthEnd })) {
            previousMonthSpending += amount;
          }
        }
      });

      // Calculate trend
      let trend: 'up' | 'down' | 'same' = 'same';
      let trendPercent = 0;

      if (previousMonthSpending > 0) {
        trendPercent = Math.round(((thisMonthSpending - previousMonthSpending) / previousMonthSpending) * 100);
        trend = trendPercent > 0 ? 'up' : trendPercent < 0 ? 'down' : 'same';
      } else if (thisMonthSpending > 0) {
        trend = 'up';
        trendPercent = 100;
      }

      return {
        thisMonth: thisMonthSpending,
        previousMonth: previousMonthSpending,
        trend,
        trendPercent: Math.abs(trendPercent),
      };
    },
    enabled: !!userId,
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 30, // 30 minutes
  });
};
