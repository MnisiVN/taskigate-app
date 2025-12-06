import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { tradeSafeClient } from '@/lib/tradeSafeClient';
import { useAuth } from '@/contexts/AuthContext';
import { parseISO, isWithinInterval, startOfMonth, endOfMonth, subMonths } from 'date-fns';

export const useTradeSafeMonthlyEarnings = () => {
  const [monthlyEarnings, setMonthlyEarnings] = useState<number>(0);
  const [previousMonthEarnings, setPreviousMonthEarnings] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    if (!user) {
      setMonthlyEarnings(0);
      setPreviousMonthEarnings(0);
      setLoading(false);
      return;
    }

    const fetchMonthlyEarnings = async () => {
      try {
        setLoading(true);
        
        // Get user's TradeSafe token ID from profile
        const { data: profile } = await supabase
          .from('profiles')
          .select('tradesafe_token_id')
          .eq('user_id', user.id)
          .single();

        if (!profile?.tradesafe_token_id) {
          setMonthlyEarnings(0);
          setPreviousMonthEarnings(0);
          setLoading(false);
          return;
        }

        // Fetch statement entries (last 200 to cover 2 months)
        const statement = await tradeSafeClient.getStatement(profile.tradesafe_token_id, 200);
        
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
              // This month (1st to now)
              thisMonthTotal += Math.abs(entry.amount);
            } else if (isWithinInterval(entryDate, { start: prevMonthStart, end: prevMonthEnd })) {
              // Previous month (1st to last day)
              lastMonthTotal += Math.abs(entry.amount);
            }
          }
        }
        
        setMonthlyEarnings(thisMonthTotal);
        setPreviousMonthEarnings(lastMonthTotal);
        setError(null);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to fetch monthly earnings';
        setError(message);
        console.error('Error fetching TradeSafe monthly earnings:', err);
        setMonthlyEarnings(0);
        setPreviousMonthEarnings(0);
      } finally {
        setLoading(false);
      }
    };

    fetchMonthlyEarnings();
  }, [user]);

  // Calculate trend percentage
  const earningsTrend = previousMonthEarnings > 0 
    ? ((monthlyEarnings - previousMonthEarnings) / previousMonthEarnings) * 100 
    : 0;

  return { monthlyEarnings, previousMonthEarnings, earningsTrend, loading, error };
};
