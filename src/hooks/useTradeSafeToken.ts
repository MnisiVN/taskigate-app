import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { tradeSafeClient } from '@/lib/tradeSafeClient';
import { CACHE_PROFILE } from '@/lib/cacheConfig';
import { queryKeys } from '@/lib/queryKeys';

interface TradeSafeTokenData {
  tokenId: string | null;
  tokenData: any | null;
}

export const useTradeSafeToken = (userId: string | undefined) => {
  return useQuery({
    queryKey: queryKeys.tradeSafe.token(userId || ''),
    queryFn: async (): Promise<TradeSafeTokenData> => {
      if (!userId) {
        return { tokenId: null, tokenData: null };
      }

      const { data: profileData } = await supabase
        .from('profiles')
        .select('tradesafe_token_id')
        .eq('user_id', userId)
        .single();

      if (!profileData?.tradesafe_token_id) {
        return { tokenId: null, tokenData: null };
      }

      const tokenId = profileData.tradesafe_token_id;
      const tokenData = await tradeSafeClient.getToken(tokenId);

      return { tokenId, tokenData };
    },
    enabled: !!userId,
    ...CACHE_PROFILE,
  });
};
