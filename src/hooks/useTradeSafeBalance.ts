import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { tradeSafeClient } from '@/lib/tradeSafeClient';
import { useAuth } from '@/contexts/AuthContext';
import { CACHE_FINANCIAL } from '@/lib/cacheConfig';

export const useTradeSafeBalance = () => {
  const { user } = useAuth();

  const { data: balance, isLoading: loading, error: queryError } = useQuery({
    queryKey: ['tradesafe-balance', user?.id],
    queryFn: async () => {
      // First try to get balance from local wallet
      const { data: wallet, error: walletError } = await supabase
        .from('wallets')
        .select('balance, held_balance')
        .eq('user_id', user!.id)
        .maybeSingle();

      // If we have local wallet data, use it
      if (!walletError && wallet) {
        const totalBalance = (wallet.balance ?? 0) + (wallet.held_balance ?? 0);
        console.log('Using local wallet balance:', totalBalance);
        return totalBalance;
      }

      // Fallback to TradeSafe API only if no local data
      console.log('No local wallet, falling back to TradeSafe API');
      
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