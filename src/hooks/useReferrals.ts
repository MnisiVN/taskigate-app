import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { queryKeys } from "@/lib/queryKeys";

interface Referral {
  id: string;
  referrer_id: string;
  referred_id: string | null;
  referral_code: string;
  status: 'pending' | 'signed_up' | 'completed' | 'rewarded';
  reward_amount: number;
  reward_claimed: boolean;
  created_at: string;
  converted_at: string | null;
  referred_profile?: {
    first_name: string | null;
    last_name: string | null;
    avatar_url: string | null;
  };
}

export const useReferrals = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const referralCodeQuery = useQuery({
    queryKey: queryKeys.referrals.code(user?.id || ''),
    queryFn: async () => {
      if (!user?.id) return null;
      
      const { data, error } = await supabase
        .rpc('get_or_create_referral_code', { user_uuid: user.id });
      
      if (error) throw error;
      return data as string;
    },
    enabled: !!user?.id,
    staleTime: Infinity, // Code doesn't change
  });

  const referralsQuery = useQuery({
    queryKey: queryKeys.referrals.byUser(user?.id || ''),
    queryFn: async () => {
      if (!user?.id) return [];
      
      const { data, error } = await supabase
        .from('referrals')
        .select('*')
        .eq('referrer_id', user.id)
        .not('referred_id', 'is', null)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      
      // Fetch referred user profiles
      const referralsWithProfiles = await Promise.all(
        (data || []).map(async (referral) => {
          if (referral.referred_id) {
            const { data: profile } = await supabase
              .from('profiles')
              .select('first_name, last_name, avatar_url')
              .eq('user_id', referral.referred_id)
              .single();
            
            return { ...referral, referred_profile: profile } as Referral;
          }
          return referral as Referral;
        })
      );
      
      return referralsWithProfiles;
    },
    enabled: !!user?.id,
    staleTime: 60000,
  });

  const statsQuery = useQuery({
    queryKey: queryKeys.referrals.stats(user?.id || ''),
    queryFn: async () => {
      if (!user?.id) return { total: 0, completed: 0, pending: 0, totalRewards: 0 };
      
      const { data, error } = await supabase
        .from('referrals')
        .select('status, reward_amount')
        .eq('referrer_id', user.id)
        .not('referred_id', 'is', null);
      
      if (error) throw error;
      
      const stats = (data || []).reduce(
        (acc, ref) => {
          acc.total++;
          if (ref.status === 'completed' || ref.status === 'rewarded') {
            acc.completed++;
            acc.totalRewards += Number(ref.reward_amount) || 0;
          } else {
            acc.pending++;
          }
          return acc;
        },
        { total: 0, completed: 0, pending: 0, totalRewards: 0 }
      );
      
      return stats;
    },
    enabled: !!user?.id,
    staleTime: 60000,
  });

  const getShareUrl = () => {
    if (!referralCodeQuery.data) return '';
    return `${window.location.origin}/auth?ref=${referralCodeQuery.data}`;
  };

  return {
    referralCode: referralCodeQuery.data,
    referrals: referralsQuery.data || [],
    stats: statsQuery.data,
    isLoading: referralCodeQuery.isLoading || referralsQuery.isLoading,
    getShareUrl,
  };
};
