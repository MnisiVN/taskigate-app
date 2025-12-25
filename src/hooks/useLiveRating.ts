import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

interface LiveRating {
  rating: number;
  totalReviews: number;
}

export const useLiveRating = (userId: string | undefined | null) => {
  return useQuery({
    queryKey: ['live-rating', userId],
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
    staleTime: 5 * 60 * 1000, // 5 minutes - profile data
    gcTime: 15 * 60 * 1000, // 15 minutes
  });
};
