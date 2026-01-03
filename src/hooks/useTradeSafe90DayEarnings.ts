import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { tradeSafeClient } from '@/lib/tradeSafeClient';
import { parseISO, subDays, isAfter } from 'date-fns';
import { CACHE_FINANCIAL_LONG } from '@/lib/cacheConfig';

/**
 * Fetch 90-day earnings for tier calculation.
 * Prioritizes local wallet ledger data, falls back to TradeSafe API.
 */
export const useTradeSafe90DayEarnings = (userId: string | undefined) => {
  return useQuery({
    queryKey: ['tradesafe-90day-earnings', userId],
    queryFn: async (): Promise<number> => {
      if (!userId) return 0;

      const now = new Date();
      const ninetyDaysAgo = subDays(now, 90);

      // First try to get earnings from local wallet ledger
      const { data: wallet } = await supabase
        .from('wallets')
        .select('id')
        .eq('user_id', userId)
        .maybeSingle();

      if (wallet?.id) {
        // Get ledger entries for the past 90 days
        const { data: ledgerEntries, error: ledgerError } = await supabase
          .from('wallet_ledger')
          .select('amount, type, direction, occurred_at, created_at')
          .eq('wallet_id', wallet.id)
          .eq('status', 'posted')
          .eq('direction', 'IN')
          .in('type', ['release', 'top_up', 'refund'])
          .gte('occurred_at', ninetyDaysAgo.toISOString())
          .order('occurred_at', { ascending: false });

        if (!ledgerError && ledgerEntries && ledgerEntries.length > 0) {
          console.log('Using local wallet ledger for 90-day earnings');
          
          let totalEarnings = 0;
          for (const entry of ledgerEntries) {
            totalEarnings += Math.abs(entry.amount);
          }

          return totalEarnings;
        }
      }

      // Fallback to TradeSafe API only if no local ledger data
      console.log('No local ledger data, falling back to TradeSafe API for 90-day earnings');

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

      // Fetch statement entries from TradeSafe (max 100 per API limit)
      const statement = await tradeSafeClient.getStatement(profile.tradesafe_token_id, 100);
      
      if (!statement || statement.length === 0) {
        return 0;
      }
      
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