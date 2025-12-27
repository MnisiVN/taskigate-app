import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface WalletLedgerEntry {
  id: string;
  wallet_id: string;
  amount: number;
  type: string;
  direction: string;
  status: string;
  ref_type: string | null;
  ref_id: string | null;
  external_provider: string | null;
  external_event_id: string | null;
  external_reference: string | null;
  currency: string;
  meta: Record<string, any> | null;
  occurred_at: string;
  created_at: string;
}

export const useWalletLedger = (limit: number = 50) => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['wallet-ledger', user?.id, limit],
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

      // Get ledger entries - order by occurred_at for correct chronological order
      const { data, error } = await supabase
        .from('wallet_ledger')
        .select('*')
        .eq('wallet_id', wallet.id)
        .eq('status', 'posted') // Only show posted entries
        .order('occurred_at', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('Error fetching wallet ledger:', error);
        throw error;
      }

      // Map to interface with backwards compatibility
      return (data || []).map(entry => ({
        ...entry,
        direction: entry.direction ?? 'IN',
        status: entry.status ?? 'posted',
        occurred_at: entry.occurred_at ?? entry.created_at,
        external_provider: entry.external_provider ?? null,
        external_event_id: entry.external_event_id ?? null,
        external_reference: entry.external_reference ?? null,
      })) as WalletLedgerEntry[];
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
    case 'credit':
      return { label: 'Wallet Top Up', sublabel: 'Funds added to wallet' };
    case 'deposit':
      return { label: 'Deposit', sublabel: 'Payment deposited' };
    case 'release':
      return { label: 'Payment Released', sublabel: 'Earnings from completed task' };
    case 'refund':
      return { label: 'Refund', sublabel: 'Payment refunded' };
    case 'withdrawal':
    case 'debit':
      return { label: 'Withdrawal', sublabel: 'Funds withdrawn to bank' };
    case 'fee':
      return { label: 'Platform Fee', sublabel: 'Service fee' };
    case 'hold':
      return { label: 'Funds Held', sublabel: 'Reserved for escrow' };
    case 'release_hold':
      return { label: 'Hold Released', sublabel: 'Funds returned to available' };
    case 'release_payout':
      return { label: 'Payout Released', sublabel: 'Payment sent to tasker' };
    case 'adjustment':
      return { label: 'Adjustment', sublabel: 'Balance adjustment' };
    default:
      return { label: entry.type, sublabel: '' };
  }
};

// Check if entry is a referral reward
export const isReferralReward = (entry: WalletLedgerEntry): boolean => {
  return entry.ref_type === 'referral_reward';
};

// Check if entry is incoming (adds to balance)
export const isIncomingEntry = (entry: WalletLedgerEntry): boolean => {
  return entry.direction === 'IN';
};

// Check if entry is outgoing (reduces balance)
export const isOutgoingEntry = (entry: WalletLedgerEntry): boolean => {
  return entry.direction === 'OUT';
};

// Get display amount with sign
export const getDisplayAmount = (entry: WalletLedgerEntry): { amount: number; isPositive: boolean } => {
  const isPositive = entry.direction === 'IN';
  return { amount: entry.amount, isPositive };
};