import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { CACHE_FINANCIAL_LONG } from "@/lib/cacheConfig";
import { queryKeys } from "@/lib/queryKeys";

/**
 * Fetch total lifetime earnings for a tasker from wallet_ledger
 * This is used to determine their tier and platform fee percentage
 */
export const useTaskerTotalEarnings = (userId: string | undefined) => {
  return useQuery({
    queryKey: queryKeys.tasker.totalEarnings(userId || ''),
    queryFn: async (): Promise<number> => {
      if (!userId) return 0;

      // Get the user's wallet
      const { data: wallet, error: walletError } = await supabase
        .from("wallets")
        .select("id")
        .eq("user_id", userId)
        .single();

      if (walletError || !wallet) {
        console.error("Error fetching wallet:", walletError);
        return 0;
      }

      // Sum all 'release' entries (earnings from completed tasks)
      const { data: ledgerEntries, error: ledgerError } = await supabase
        .from("wallet_ledger")
        .select("amount")
        .eq("wallet_id", wallet.id)
        .eq("type", "release");

      if (ledgerError) {
        console.error("Error fetching ledger entries:", ledgerError);
        return 0;
      }

      // Calculate total earnings
      const totalEarnings = ledgerEntries?.reduce((sum, entry) => {
        return sum + Math.abs(Number(entry.amount || 0));
      }, 0) || 0;

      return totalEarnings;
    },
    enabled: !!userId,
    ...CACHE_FINANCIAL_LONG,
  });
};
