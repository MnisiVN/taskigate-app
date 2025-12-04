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
}

export const useTopRatedInArea = (userLocation: string | null | undefined, limit: number = 5) => {
  return useQuery({
    queryKey: ['top-rated-in-area', userLocation, limit],
    queryFn: async () => {
      // Get top rated taskers, preferring those in user's area
      let query = supabase
        .from('profiles')
        .select('user_id, first_name, last_name, avatar_url, rating, total_reviews, location, bio')
        .eq('role', 'tasker')
        .gte('rating', 4.0)
        .gt('total_reviews', 0)
        .order('rating', { ascending: false })
        .order('total_reviews', { ascending: false })
        .limit(limit);

      const { data, error } = await query;
      
      if (error) throw error;
      
      // Sort to prioritize taskers in user's area
      if (userLocation && data) {
        const userCity = userLocation.split(',')[0]?.trim().toLowerCase();
        return data.sort((a, b) => {
          const aInArea = a.location?.toLowerCase().includes(userCity || '') ? 1 : 0;
          const bInArea = b.location?.toLowerCase().includes(userCity || '') ? 1 : 0;
          return bInArea - aInArea;
        }) as TopRatedTasker[];
      }
      
      return (data || []) as TopRatedTasker[];
    },
    staleTime: 5 * 60 * 1000,
  });
};
