import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { tradeSafeClient } from '@/lib/tradeSafeClient';
import { useAuth } from '@/contexts/AuthContext';
import { CACHE_FINANCIAL } from '@/lib/cacheConfig';

export const useTradeSafeBalance = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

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

  // Subscribe to real-time wallet updates to keep balance in sync
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('tradesafe-balance-sync')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'wallets',
          filter: `user_id=eq.${user.id}`
        },
        (payload) => {
          if (payload.eventType === 'UPDATE' || payload.eventType === 'INSERT') {
            const newWallet = payload.new as any;
            const newBalance = (newWallet.balance ?? 0) + (newWallet.held_balance ?? 0);
            // Update the cache with the new balance
            queryClient.setQueryData(['tradesafe-balance', user.id], newBalance);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, queryClient]);

  const error = queryError ? (queryError instanceof Error ? queryError.message : 'Failed to fetch balance') : null;

  return { balance: balance ?? null, loading, error };
};
