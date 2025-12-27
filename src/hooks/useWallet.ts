import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { CACHE_FINANCIAL } from '@/lib/cacheConfig';

export interface Wallet {
  id: string;
  user_id: string;
  balance: number;
  held_balance: number;
  currency: string;
  version: number;
  created_at: string;
  updated_at: string;
}

export const useWallet = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: wallet, isLoading: loading, error: queryError } = useQuery({
    queryKey: ['wallet', user?.id],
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
            held_balance: 0,
            currency: 'ZAR'
          })
          .select()
          .single();

        if (createError) throw createError;
        return newWallet as Wallet;
      }
      
      // Handle backwards compatibility for wallets without held_balance
      return {
        ...data,
        held_balance: data.held_balance ?? 0,
        version: data.version ?? 0
      } as Wallet;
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
            const newWallet = payload.new as any;
            queryClient.setQueryData(['wallet', user.id], {
              ...newWallet,
              held_balance: newWallet.held_balance ?? 0,
              version: newWallet.version ?? 0
            } as Wallet);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, queryClient]);

  const error = queryError ? (queryError instanceof Error ? queryError.message : 'Failed to fetch wallet') : null;

  // Computed values for convenience
  const availableBalance = wallet?.balance ?? 0;
  const heldBalance = wallet?.held_balance ?? 0;
  const totalBalance = availableBalance + heldBalance;

  return { 
    wallet: wallet ?? null, 
    loading, 
    error,
    // Convenience accessors
    availableBalance,
    heldBalance,
    totalBalance
  };
};