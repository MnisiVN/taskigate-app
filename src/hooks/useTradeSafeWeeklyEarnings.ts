import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { tradeSafeClient } from '@/lib/tradeSafeClient';
import { useAuth } from '@/contexts/AuthContext';
import { subDays, parseISO, isAfter } from 'date-fns';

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
        const oneWeekAgo = subDays(now, 7);
        const twoWeeksAgo = subDays(now, 14);
        
        let thisWeekTotal = 0;
        let lastWeekTotal = 0;
        
        for (const entry of statement) {
          // Only count credit/release entries (money coming in)
          if (entry.type === 'CREDIT' || entry.type === 'RELEASE' || entry.type === 'PAYOUT') {
            const entryDate = parseISO(entry.createdAt || entry.date);
            
            if (isAfter(entryDate, oneWeekAgo)) {
              // This week
              thisWeekTotal += Math.abs(entry.amount);
            } else if (isAfter(entryDate, twoWeeksAgo)) {
              // Last week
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
