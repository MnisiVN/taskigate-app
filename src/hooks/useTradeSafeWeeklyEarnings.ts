import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { startOfWeek, endOfWeek, subWeeks } from 'date-fns';

export const useTradeSafeWeeklyEarnings = () => {
  const { user } = useAuth();

  const { data, isLoading: loading, error: queryError } = useQuery({
    queryKey: ['tradesafe-weekly-earnings', user?.id],
    queryFn: async () => {
      const now = new Date();
      
      // This week: Monday 00:00 to now
      const thisWeekStart = startOfWeek(now, { weekStartsOn: 1 });
      const thisWeekEnd = now;
      
      // Previous week: Last Monday 00:00 to last Sunday 23:59:59
      const prevWeekStart = startOfWeek(subWeeks(now, 1), { weekStartsOn: 1 });
      const prevWeekEnd = endOfWeek(subWeeks(now, 1), { weekStartsOn: 1 });

      // Helper function to calculate earnings for a date range using escrow-based approach
      const calculateEarningsForRange = async (rangeStart: Date, rangeEnd: Date): Promise<number> => {
        // Step 1: Get tasks completed in this range from task_status_history
        const { data: completions, error: completionsError } = await supabase
          .from('task_status_history')
          .select('task_id')
          .eq('status', 'completed')
          .gte('changed_at', rangeStart.toISOString())
          .lt('changed_at', rangeEnd.toISOString());

        if (completionsError || !completions || completions.length === 0) {
          return 0;
        }

        const taskIds = [...new Set(completions.map(c => c.task_id))];

        // Step 2: Filter to tasks where this user was the tasker (via accepted bid)
        const { data: taskerTasks, error: taskerError } = await supabase
          .from('bids')
          .select('task_id')
          .eq('tasker_id', user!.id)
          .eq('status', 'accepted')
          .in('task_id', taskIds);

        if (taskerError || !taskerTasks || taskerTasks.length === 0) {
          return 0;
        }

        const taskerTaskIds = taskerTasks.map(t => t.task_id);

        // Step 3: Get escrows for these tasks
        const { data: escrows, error: escrowError } = await supabase
          .from('escrows')
          .select('amount, platform_fee_percent')
          .eq('ref_type', 'task')
          .eq('payee_id', user!.id)
          .in('ref_id', taskerTaskIds);

        if (escrowError || !escrows || escrows.length === 0) {
          return 0;
        }

        // Step 4: Calculate net earnings (amount after platform fee)
        const totalEarnings = escrows.reduce((sum, escrow) => {
          const feePercent = Number(escrow.platform_fee_percent) || 0;
          const netAmount = Number(escrow.amount) * (1 - feePercent / 100);
          return sum + netAmount;
        }, 0);

        return totalEarnings;
      };

      // Calculate earnings for both weeks
      const [thisWeekTotal, lastWeekTotal] = await Promise.all([
        calculateEarningsForRange(thisWeekStart, thisWeekEnd),
        calculateEarningsForRange(prevWeekStart, prevWeekEnd)
      ]);

      // If escrow-based calculation returns 0, try wallet ledger as fallback
      if (thisWeekTotal === 0 && lastWeekTotal === 0) {
        const { data: wallet } = await supabase
          .from('wallets')
          .select('id')
          .eq('user_id', user!.id)
          .maybeSingle();

        if (wallet?.id) {
          const { data: ledgerEntries } = await supabase
            .from('wallet_ledger')
            .select('amount, occurred_at, created_at')
            .eq('wallet_id', wallet.id)
            .eq('status', 'posted')
            .eq('direction', 'IN')
            .in('type', ['release', 'top_up', 'refund'])
            .gte('occurred_at', prevWeekStart.toISOString())
            .order('occurred_at', { ascending: false });

          if (ledgerEntries && ledgerEntries.length > 0) {
            let thisWeekLedger = 0;
            let lastWeekLedger = 0;

            for (const entry of ledgerEntries) {
              const entryDate = new Date(entry.occurred_at || entry.created_at);
              
              if (entryDate >= thisWeekStart && entryDate <= thisWeekEnd) {
                thisWeekLedger += Math.abs(entry.amount);
              } else if (entryDate >= prevWeekStart && entryDate <= prevWeekEnd) {
                lastWeekLedger += Math.abs(entry.amount);
              }
            }

            return { weeklyEarnings: thisWeekLedger, previousWeekEarnings: lastWeekLedger };
          }
        }
      }
      
      return { weeklyEarnings: thisWeekTotal, previousWeekEarnings: lastWeekTotal };
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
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
