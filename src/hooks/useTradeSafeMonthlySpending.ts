import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { startOfMonth, subMonths, endOfMonth, isWithinInterval, parseISO } from "date-fns";
import { CACHE_FINANCIAL_LONG } from "@/lib/cacheConfig";
import { queryKeys } from "@/lib/queryKeys";

export interface MonthlySpendingData {
  thisMonth: number;
  previousMonth: number;
  trend: 'up' | 'down' | 'same';
  trendPercent: number;
}

export const useTradeSafeMonthlySpending = (userId: string | undefined) => {
  return useQuery({
    queryKey: queryKeys.tradeSafe.monthlySpending(userId || ''),
    queryFn: async (): Promise<MonthlySpendingData | null> => {
      if (!userId) return null;

      const now = new Date();
      
      // This month: 1st of current month to now (calendar-based)
      const thisMonthStart = startOfMonth(now);
      const thisMonthEnd = now;
      
      // Previous month: 1st to end of previous month (full calendar month)
      const prevMonthStart = startOfMonth(subMonths(now, 1));
      const prevMonthEnd = endOfMonth(subMonths(now, 1));

      // Fetch escrows where the user is the payer (client)
      // This tracks actual task payments, not just wallet transactions
      const { data: escrows, error } = await supabase
        .from("escrows")
        .select("amount, created_at, status")
        .eq("payer_id", userId)
        .in("status", ["escrow_funded", "started", "releasable", "released"]) // Funded/completed escrows
        .gte("created_at", prevMonthStart.toISOString());

      if (error) {
        console.error("Error fetching escrows for spending:", error);
        return null;
      }

      let thisMonthSpending = 0;
      let previousMonthSpending = 0;

      escrows?.forEach((escrow) => {
        const escrowDate = parseISO(escrow.created_at);
        const amount = Number(escrow.amount || 0);

        // Check if in current month
        if (isWithinInterval(escrowDate, { start: thisMonthStart, end: thisMonthEnd })) {
          thisMonthSpending += amount;
        }
        
        // Check if in previous month
        if (isWithinInterval(escrowDate, { start: prevMonthStart, end: prevMonthEnd })) {
          previousMonthSpending += amount;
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
    ...CACHE_FINANCIAL_LONG,
  });
};
