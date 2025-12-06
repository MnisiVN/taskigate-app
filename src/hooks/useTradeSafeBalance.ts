import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { tradeSafeClient } from '@/lib/tradeSafeClient';
import { useAuth } from '@/contexts/AuthContext';

export const useTradeSafeBalance = () => {
  const [balance, setBalance] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    if (!user) {
      setBalance(null);
      setLoading(false);
      return;
    }

    const fetchBalance = async () => {
      try {
        setLoading(true);
        
        // Get user's TradeSafe token ID from profile
        const { data: profile } = await supabase
          .from('profiles')
          .select('tradesafe_token_id')
          .eq('user_id', user.id)
          .single();

        if (profile?.tradesafe_token_id) {
          const tokenInfo = await tradeSafeClient.getToken(profile.tradesafe_token_id);
          setBalance(tokenInfo?.balance || 0);
        } else {
          setBalance(0);
        }
        
        setError(null);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to fetch balance';
        setError(message);
        console.error('Error fetching TradeSafe balance:', err);
        setBalance(0);
      } finally {
        setLoading(false);
      }
    };

    fetchBalance();
  }, [user]);

  return { balance, loading, error };
};
