import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { tradeSafeClient } from '@/lib/tradeSafeClient';
import { useAuth } from '@/contexts/AuthContext';
import { CACHE_FINANCIAL } from '@/lib/cacheConfig';
import { queryKeys } from '@/lib/queryKeys';

export const useTradeSafeBalance = () => {
  const { user } = useAuth();

  const { data: balance, isLoading: loading, error: queryError } = useQuery({
    queryKey: queryKeys.tradeSafe.balance(user?.id || ''),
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
    ...CACHE_FINANCIAL,
  });

  const error = queryError ? (queryError instanceof Error ? queryError.message : 'Failed to fetch balance') : null;

  return { balance: balance ?? null, loading, error };
};
