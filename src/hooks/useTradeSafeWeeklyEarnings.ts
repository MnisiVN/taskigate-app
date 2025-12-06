import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { tradeSafeClient } from '@/lib/tradeSafeClient';
import { useAuth } from '@/contexts/AuthContext';
import { parseISO, isWithinInterval, startOfWeek, endOfWeek, subWeeks } from 'date-fns';

export const useTradeSafeWeeklyEarnings = () => {
  const [weeklyEarnings, setWeeklyEarnings] = useState<number>(0);
  const [previousWeekEarnings, setPreviousWeekEarnings] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    if (!user) {
      setWeeklyEarnings(0);
      setPreviousWeekEarnings(0);
      setLoading(false);
      return;
    }

    const fetchWeeklyEarnings = async () => {
      try {
        setLoading(true);
        
        // Get user's TradeSafe token ID from profile
        const { data: profile } = await supabase
          .from('profiles')
          .select('tradesafe_token_id')
          .eq('user_id', user.id)
          .single();

        if (!profile?.tradesafe_token_id) {
          setWeeklyEarnings(0);
          setPreviousWeekEarnings(0);
          setLoading(false);
          return;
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
              // This week (Monday to now)
              thisWeekTotal += Math.abs(entry.amount);
            } else if (isWithinInterval(entryDate, { start: prevWeekStart, end: prevWeekEnd })) {
              // Previous week (last Monday to last Sunday)
              lastWeekTotal += Math.abs(entry.amount);
            }
          }
        }
        
        setWeeklyEarnings(thisWeekTotal);
        setPreviousWeekEarnings(lastWeekTotal);
        setError(null);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to fetch weekly earnings';
        setError(message);
        console.error('Error fetching TradeSafe weekly earnings:', err);
        setWeeklyEarnings(0);
        setPreviousWeekEarnings(0);
      } finally {
        setLoading(false);
      }
    };

    fetchWeeklyEarnings();
  }, [user]);

  // Calculate trend percentage
  const earningsTrend = previousWeekEarnings > 0 
    ? ((weeklyEarnings - previousWeekEarnings) / previousWeekEarnings) * 100 
    : 0;

  return { weeklyEarnings, previousWeekEarnings, earningsTrend, loading, error };
};
