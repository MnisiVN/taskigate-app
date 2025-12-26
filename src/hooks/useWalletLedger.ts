import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { queryKeys } from "@/lib/queryKeys";

export interface WalletLedgerEntry {
  id: string;
  wallet_id: string;
  amount: number;
  type: string;
  ref_type: string | null;
  ref_id: string | null;
  currency: string;
  meta: Record<string, any> | null;
  created_at: string;
}

export const useWalletLedger = (limit: number = 50) => {
  const { user } = useAuth();

  return useQuery({
    queryKey: [...queryKeys.wallet.ledger(user?.id || ''), limit],
    queryFn: async () => {
      if (!user?.id) return [];

      // First get the user's wallet
      const { data: wallet, error: walletError } = await supabase
        .from('wallets')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (walletError || !wallet) {
        console.error('Wallet not found:', walletError);
        return [];
      }

      // Get ledger entries
      const { data, error } = await supabase
        .from('wallet_ledger')
        .select('*')
        .eq('wallet_id', wallet.id)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('Error fetching wallet ledger:', error);
        throw error;
      }

      return (data || []) as WalletLedgerEntry[];
    },
    enabled: !!user?.id,
    staleTime: 60000,
  });
};

// Helper to get human-readable label for ledger entries
export const getLedgerEntryLabel = (entry: WalletLedgerEntry): { label: string; sublabel: string } => {
  if (entry.ref_type === 'referral_reward') {
    const meta = entry.meta as Record<string, any> | null;
    const reason = meta?.reason || 'Referral reward';
    if (reason.includes('friend completed')) {
      return { label: 'Referral Reward', sublabel: 'Your friend completed their first task!' };
    }
    return { label: 'Referral Reward', sublabel: 'You completed your first task!' };
  }

  switch (entry.type) {
    case 'top_up':
      return { label: 'Wallet Top Up', sublabel: 'Funds added to wallet' };
    case 'deposit':
      return { label: 'Deposit', sublabel: 'Payment deposited' };
    case 'release':
      return { label: 'Payment Released', sublabel: 'Earnings from completed task' };
    case 'refund':
      return { label: 'Refund', sublabel: 'Payment refunded' };
    case 'withdrawal':
      return { label: 'Withdrawal', sublabel: 'Funds withdrawn to bank' };
    case 'fee':
      return { label: 'Platform Fee', sublabel: 'Service fee' };
    default:
      return { label: entry.type, sublabel: '' };
  }
};

// Check if entry is a referral reward
export const isReferralReward = (entry: WalletLedgerEntry): boolean => {
  return entry.ref_type === 'referral_reward';
};
