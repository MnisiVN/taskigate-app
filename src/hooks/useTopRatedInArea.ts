import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface TopRatedTasker {
  user_id: string;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
  rating: number | null;
  total_reviews: number | null;
  location: string | null;
  bio: string | null;
  liveRating?: number;
  liveReviewCount?: number;
}

export const useTopRatedInArea = (userLocation: string | null | undefined, limit: number = 5) => {
  return useQuery({
    queryKey: ['top-rated-in-area', userLocation, limit],
    queryFn: async () => {
      // Get taskers with role 'tasker'
      const { data: taskers, error: taskersError } = await supabase
        .from('profiles')
        .select('user_id, first_name, last_name, avatar_url, rating, total_reviews, location, bio')
        .eq('role', 'tasker')
        .limit(50); // Fetch more to filter and sort

      if (taskersError) throw taskersError;
      if (!taskers || taskers.length === 0) return [];

      // Get live ratings from reviews table for all these taskers
      const taskerIds = taskers.map(t => t.user_id);
      const { data: reviews, error: reviewsError } = await supabase
        .from('reviews')
        .select('ratee_id, rating')
        .in('ratee_id', taskerIds);

      if (reviewsError) throw reviewsError;

      // Calculate live ratings for each tasker
      const ratingMap = new Map<string, { sum: number; count: number }>();
      (reviews || []).forEach(review => {
        const existing = ratingMap.get(review.ratee_id) || { sum: 0, count: 0 };
        existing.sum += review.rating;
        existing.count += 1;
        ratingMap.set(review.ratee_id, existing);
      });

      // Attach live ratings to taskers
      const taskersWithLiveRatings = taskers.map(tasker => {
        const ratingData = ratingMap.get(tasker.user_id);
        return {
          ...tasker,
          liveRating: ratingData ? ratingData.sum / ratingData.count : 0,
          liveReviewCount: ratingData?.count || 0,
        };
      });

      // Filter to only those with reviews and rating >= 4.0
      let filtered = taskersWithLiveRatings.filter(t => t.liveReviewCount > 0 && t.liveRating >= 4.0);

      // Sort by live rating (descending), then by review count (descending)
      filtered.sort((a, b) => {
        if (b.liveRating !== a.liveRating) return b.liveRating - a.liveRating;
        return b.liveReviewCount - a.liveReviewCount;
      });

      // If user has location, prioritize taskers in their area (but keep rating order within area groups)
      if (userLocation) {
        const userCity = userLocation.split(',')[0]?.trim().toLowerCase();
        if (userCity) {
          const inArea = filtered.filter(t => t.location?.toLowerCase().includes(userCity));
          const notInArea = filtered.filter(t => !t.location?.toLowerCase().includes(userCity));
          filtered = [...inArea, ...notInArea];
        }
      }

      return filtered.slice(0, limit) as TopRatedTasker[];
    },
    staleTime: 5 * 60 * 1000,
  });
};
