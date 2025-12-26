import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { CACHE_PROFILE } from '@/lib/cacheConfig';
import { queryKeys } from '@/lib/queryKeys';

interface LiveRating {
  rating: number;
  totalReviews: number;
}

export const useLiveRating = (userId: string | undefined | null) => {
  return useQuery({
    queryKey: queryKeys.reviews.liveRating(userId || ''),
    queryFn: async (): Promise<LiveRating> => {
      if (!userId) {
        return { rating: 0, totalReviews: 0 };
      }

      const { data, error } = await supabase
        .from('reviews')
        .select('rating')
        .eq('ratee_id', userId);

      if (error) {
        console.error('Error fetching live rating:', error);
        throw error;
      }

      if (!data || data.length === 0) {
        return { rating: 0, totalReviews: 0 };
      }

      const totalReviews = data.length;
      const averageRating = data.reduce((sum, review) => sum + review.rating, 0) / totalReviews;

      return {
        rating: Math.round(averageRating * 10) / 10, // Round to 1 decimal
        totalReviews
      };
    },
    enabled: !!userId,
    ...CACHE_PROFILE,
  });
};
