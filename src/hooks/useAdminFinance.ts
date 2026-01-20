import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import type { Database } from '@/integrations/supabase/types';

export const useAdminEscrows = (status?: string) => {
  return useQuery({
    queryKey: ['admin-escrows', status],
    queryFn: async () => {
      let query = supabase
        .from('escrows')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (status && status !== 'all') {
        query = query.eq('status', status as Database['public']['Enums']['escrow_status']);
      }

      const { data, error } = await query;
      if (error) throw error;
      if (!data || data.length === 0) return [];

      // Get unique payer/payee IDs and fetch profiles
      const payerIds = data.map(e => e.payer_id);
      const payeeIds = data.map(e => e.payee_id);
      const allUserIds = [...new Set([...payerIds, ...payeeIds])];
      
      const { data: profiles } = await supabase.rpc('get_public_profiles', { 
        profile_user_ids: allUserIds 
      });

      // Get task info for escrows with ref_type = 'task'
      const taskIds = data.filter(e => e.ref_type === 'task').map(e => e.ref_id);
      let taskMap = new Map<string, { id: string; title: string; status: string }>();
      
      if (taskIds.length > 0) {
        const { data: tasks } = await supabase
          .from('tasks')
          .select('id, title, status')
          .in('id', taskIds);
        
        if (tasks) {
          taskMap = new Map(tasks.map(t => [t.id, t]));
        }
      }

      type ProfileData = { user_id: string; first_name: string | null; last_name: string | null; avatar_url: string | null };
      const profileMap = new Map<string, ProfileData>(
        (profiles as ProfileData[] || []).map(p => [p.user_id, p])
      );

      return data.map(escrow => ({
        ...escrow,
        payer_profile: profileMap.get(escrow.payer_id),
        payee_profile: profileMap.get(escrow.payee_id),
        task: escrow.ref_type === 'task' ? taskMap.get(escrow.ref_id) : null,
      }));
    },
  });
};

export const useUpdateEscrowStatus = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ 
      escrowId, 
      status,
      previousStatus,
    }: { 
      escrowId: string; 
      status: string;
      previousStatus?: string;
    }) => {
      const { error } = await supabase
        .from('escrows')
        .update({ status: status as Database['public']['Enums']['escrow_status'], updated_at: new Date().toISOString() })
        .eq('id', escrowId);

      if (error) throw error;

      // Log to audit
      if (user?.id) {
        await supabase.from('admin_audit').insert({
          admin_id: user.id,
          action: 'update_status',
          entity_type: 'escrow',
          entity_id: escrowId,
          diff_json: { from: previousStatus, to: status },
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-escrows'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-log'] });
      toast.success('Escrow status updated');
    },
    onError: (error) => {
      toast.error('Failed to update escrow: ' + error.message);
    },
  });
};

export const useAdminWallets = (search?: string) => {
  return useQuery({
    queryKey: ['admin-wallets', search],
    queryFn: async () => {
      const { data: wallets, error } = await supabase
        .from('wallets')
        .select('*')
        .order('balance', { ascending: false })
        .limit(100);

      if (error) throw error;

      // Get user profiles for these wallets
      const userIds = wallets.map(w => w.user_id);
      const { data: profiles } = await supabase
        .rpc('get_public_profiles', { profile_user_ids: userIds });

      // Also fetch tradesafe_token_id from profiles table (not included in get_public_profiles)
      const { data: tokenInfo } = await supabase
        .from('profiles')
        .select('user_id, tradesafe_token_id')
        .in('user_id', userIds);

      return wallets.map(wallet => ({
        ...wallet,
        profile: profiles?.find(p => p.user_id === wallet.user_id),
        tradesafe_token_id: tokenInfo?.find(t => t.user_id === wallet.user_id)?.tradesafe_token_id,
      }));
    },
  });
};

export const useWalletLedger = (walletId?: string) => {
  return useQuery({
    queryKey: ['admin-wallet-ledger', walletId],
    queryFn: async () => {
      if (!walletId) return [];

      const { data, error } = await supabase
        .from('wallet_ledger')
        .select('*')
        .eq('wallet_id', walletId)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      return data;
    },
    enabled: !!walletId,
  });
};

export const useAdjustWalletBalance = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ 
      userId, 
      amount, 
      reason 
    }: { 
      userId: string; 
      amount: number;
      reason: string;
    }) => {
      // Get user's wallet
      const { data: wallets, error: walletError } = await supabase
        .from('wallets')
        .select('id, balance')
        .eq('user_id', userId)
        .single();

      if (walletError) throw walletError;

      // Update balance
      const newBalance = wallets.balance + amount;
      const { error: updateError } = await supabase
        .from('wallets')
        .update({ balance: newBalance })
        .eq('id', wallets.id);

      if (updateError) throw updateError;

      // Add ledger entry
      const { error: ledgerError } = await supabase
        .from('wallet_ledger')
        .insert({
          wallet_id: wallets.id,
          amount: amount,
          type: amount > 0 ? 'top_up' : 'withdrawal',
          meta: { admin_adjustment: true, reason },
        });

      if (ledgerError) throw ledgerError;

      // Log to audit
      if (user?.id) {
        await supabase.from('admin_audit').insert({
          admin_id: user.id,
          action: 'adjust',
          entity_type: 'wallet',
          entity_id: wallets.id,
          diff_json: { user_id: userId, amount, reason, new_balance: newBalance },
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-wallets'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-log'] });
      toast.success('Wallet balance adjusted');
    },
    onError: (error) => {
      toast.error('Failed to adjust balance: ' + error.message);
    },
  });
};

export const useAdminReferrals = () => {
  return useQuery({
    queryKey: ['admin-referrals'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('referrals')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;
      if (!data || data.length === 0) return [];

      // Get unique referrer IDs and fetch profiles
      const referrerIds = [...new Set(data.map(r => r.referrer_id))];
      const referredIds = data.filter(r => r.referred_id).map(r => r.referred_id!);
      const allUserIds = [...new Set([...referrerIds, ...referredIds])];
      
      const { data: profiles } = await supabase.rpc('get_public_profiles', { 
        profile_user_ids: allUserIds 
      });

      type ProfileData = { user_id: string; first_name: string | null; last_name: string | null; avatar_url: string | null };
      const profileMap = new Map<string, ProfileData>(
        (profiles as ProfileData[] || []).map(p => [p.user_id, p])
      );

      return data.map(referral => ({
        ...referral,
        referrer_profile: profileMap.get(referral.referrer_id),
        referred_profile: referral.referred_id ? profileMap.get(referral.referred_id) : null,
      }));
    },
  });
};

export const useProcessReferralReward = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (referralId: string) => {
      const { error } = await supabase
        .from('referrals')
        .update({ 
          reward_claimed: true,
          status: 'completed',
        })
        .eq('id', referralId);

      if (error) throw error;

      // Log to audit
      if (user?.id) {
        await supabase.from('admin_audit').insert({
          admin_id: user.id,
          action: 'process',
          entity_type: 'referral',
          entity_id: referralId,
          diff_json: { reward_claimed: true, status: 'completed' },
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-referrals'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-log'] });
      toast.success('Referral reward processed');
    },
    onError: (error) => {
      toast.error('Failed to process reward: ' + error.message);
    },
  });
};
