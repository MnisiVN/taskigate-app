import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchLiveRatings } from "@/hooks/useLiveRatings";
import { CACHE_PROFILE } from "@/lib/cacheConfig";
import { queryKeys } from "@/lib/queryKeys";

interface FavoriteTasker {
  id: string;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
  rating: number | null;
  total_reviews: number | null;
  tasks_completed: number;
}

// Get taskers the user has worked with most frequently
export const useFavoriteTaskers = (userId: string | undefined, limit: number = 5) => {
  return useQuery({
    queryKey: [...queryKeys.tasker.favorites(userId || ''), limit],
    queryFn: async () => {
      if (!userId) return [];

      // Get completed tasks for this user with their taskers
      const { data: tasks, error } = await supabase
        .from("tasks")
        .select(`
          id,
          bids!fk_tasks_accepted_bid (
            tasker_id
          )
        `)
        .eq("client_id", userId)
        .eq("status", "completed")
        .not("accepted_bid_id", "is", null);

      if (error) throw error;

      // Count tasks per tasker
      const taskerCounts: Record<string, number> = {};
      (tasks || []).forEach((task: any) => {
        if (task.bids?.tasker_id) {
          taskerCounts[task.bids.tasker_id] = (taskerCounts[task.bids.tasker_id] || 0) + 1;
        }
      });

      const topTaskerIds = Object.entries(taskerCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, limit)
        .map(([id]) => id);

      if (topTaskerIds.length === 0) return [];

      // Get tasker profiles
      const { data: profiles, error: profileError } = await supabase
        .from("profiles")
        .select("user_id, first_name, last_name, avatar_url")
        .in("user_id", topTaskerIds);

      if (profileError) throw profileError;

      // Fetch live ratings for all top taskers
      const liveRatings = await fetchLiveRatings(topTaskerIds);

      return topTaskerIds.map((id) => {
        const profile = profiles?.find((p) => p.user_id === id);
        const userRating = liveRatings[id] || { rating: 0, totalReviews: 0 };
        return {
          id,
          first_name: profile?.first_name,
          last_name: profile?.last_name,
          avatar_url: profile?.avatar_url,
          rating: userRating.rating,
          total_reviews: userRating.totalReviews,
          tasks_completed: taskerCounts[id],
        };
      }) as FavoriteTasker[];
    },
    enabled: !!userId,
    ...CACHE_PROFILE,
  });
};
