import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { CACHE_PROFILE } from "@/lib/cacheConfig";
import { queryKeys } from "@/lib/queryKeys";

interface TopEarner {
  user_id: string;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
  total_earned: number;
  completed_tasks: number;
  rating: number | null;
  total_reviews: number | null;
}

export const useTopEarners = (limit: number = 5) => {
  return useQuery({
    queryKey: [...queryKeys.leaderboard.topEarners(), limit],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_top_earners_this_week", {
        limit_count: limit,
      });

      if (error) {
        console.error("Error fetching top earners:", error);
        throw error;
      }

      return (data as TopEarner[]) || [];
    },
    ...CACHE_PROFILE,
  });
};
