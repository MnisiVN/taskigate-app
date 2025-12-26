import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { CACHE_PROFILE } from '@/lib/cacheConfig';
import { queryKeys } from '@/lib/queryKeys';

interface LiveRatingsMap {
  [userId: string]: {
    rating: number;
    totalReviews: number;
  };
}

/**
 * Fetches live ratings for multiple users at once from the reviews table.
 * Returns a map of userId -> { rating, totalReviews }
 */
export const useLiveRatings = (userIds: string[]) => {
  return useQuery({
    queryKey: queryKeys.reviews.liveRatings(userIds.sort()),
    queryFn: async (): Promise<LiveRatingsMap> => {
      if (!userIds || userIds.length === 0) {
        return {};
      }

      // Fetch all reviews for the given user IDs
      const { data, error } = await supabase
        .from('reviews')
        .select('ratee_id, rating')
        .in('ratee_id', userIds);

      if (error) {
        console.error('Error fetching live ratings:', error);
        throw error;
      }

      // Aggregate ratings by user
      const ratingsMap: LiveRatingsMap = {};
      
      // Initialize all users with default values
      userIds.forEach(userId => {
        ratingsMap[userId] = { rating: 0, totalReviews: 0 };
      });

      if (data && data.length > 0) {
        // Group reviews by ratee_id
        const reviewsByUser: { [userId: string]: number[] } = {};
        
        data.forEach(review => {
          if (!reviewsByUser[review.ratee_id]) {
            reviewsByUser[review.ratee_id] = [];
          }
          reviewsByUser[review.ratee_id].push(review.rating);
        });

        // Calculate averages
        Object.entries(reviewsByUser).forEach(([userId, ratings]) => {
          const totalReviews = ratings.length;
          const averageRating = ratings.reduce((sum, r) => sum + r, 0) / totalReviews;
          ratingsMap[userId] = {
            rating: Math.round(averageRating * 10) / 10,
            totalReviews
          };
        });
      }

      return ratingsMap;
    },
    enabled: userIds.length > 0,
    ...CACHE_PROFILE,
  });
};

/**
 * Helper function to fetch live ratings synchronously within a query function.
 * Use this when you need ratings inside another query.
 */
export const fetchLiveRatings = async (userIds: string[]): Promise<LiveRatingsMap> => {
  if (!userIds || userIds.length === 0) {
    return {};
  }

  const { data, error } = await supabase
    .from('reviews')
    .select('ratee_id, rating')
    .in('ratee_id', userIds);

  if (error) {
    console.error('Error fetching live ratings:', error);
    return {};
  }

  const ratingsMap: LiveRatingsMap = {};
  
  // Initialize all users with default values
  userIds.forEach(userId => {
    ratingsMap[userId] = { rating: 0, totalReviews: 0 };
  });

  if (data && data.length > 0) {
    const reviewsByUser: { [userId: string]: number[] } = {};
    
    data.forEach(review => {
      if (!reviewsByUser[review.ratee_id]) {
        reviewsByUser[review.ratee_id] = [];
      }
      reviewsByUser[review.ratee_id].push(review.rating);
    });

    Object.entries(reviewsByUser).forEach(([userId, ratings]) => {
      const totalReviews = ratings.length;
      const averageRating = ratings.reduce((sum, r) => sum + r, 0) / totalReviews;
      ratingsMap[userId] = {
        rating: Math.round(averageRating * 10) / 10,
        totalReviews
      };
    });
  }

  return ratingsMap;
};
