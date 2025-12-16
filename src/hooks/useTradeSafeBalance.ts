import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { tradeSafeClient } from '@/lib/tradeSafeClient';
import { useAuth } from '@/contexts/AuthContext';

export const useTradeSafeBalance = () => {
  const { user } = useAuth();

  const { data: balance, isLoading: loading, error: queryError } = useQuery({
    queryKey: ['tradesafe-balance', user?.id],
    queryFn: async () => {
      // Get user's TradeSafe token ID from profile
      const { data: profile } = await supabase
        .from('profiles')
        .select('tradesafe_token_id')
        .eq('user_id', user!.id)
        .single();

      if (profile?.tradesafe_token_id) {
        const tokenInfo = await tradeSafeClient.getToken(profile.tradesafe_token_id);
        return tokenInfo?.balance || 0;
      }
      return 0;
    },
    enabled: !!user,
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });

  const error = queryError ? (queryError instanceof Error ? queryError.message : 'Failed to fetch balance') : null;

  return { balance: balance ?? null, loading, error };
};
