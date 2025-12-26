import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import type { Tables } from '@/integrations/supabase/types';
import { CACHE_FINANCIAL } from '@/lib/cacheConfig';
import { queryKeys } from '@/lib/queryKeys';

type Wallet = Tables<'wallets'>;

export const useWallet = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: wallet, isLoading: loading, error: queryError } = useQuery({
    queryKey: queryKeys.wallet.byUser(user?.id ?? ''),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('wallets')
        .select('*')
        .eq('user_id', user!.id)
        .maybeSingle();

      if (error) throw error;
      
      // If wallet doesn't exist, create one
      if (!data) {
        const { data: newWallet, error: createError } = await supabase
          .from('wallets')
          .insert({
            user_id: user!.id,
            balance: 0,
            currency: 'ZAR'
          })
          .select()
          .single();

        if (createError) throw createError;
        return newWallet as Wallet;
      }
      
      return data as Wallet;
    },
    enabled: !!user,
    ...CACHE_FINANCIAL,
  });

  // Subscribe to real-time updates
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('wallet-changes')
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
            queryClient.setQueryData(queryKeys.wallet.byUser(user.id), payload.new as Wallet);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, queryClient]);

  const error = queryError ? (queryError instanceof Error ? queryError.message : 'Failed to fetch wallet') : null;

  return { wallet: wallet ?? null, loading, error };
};
