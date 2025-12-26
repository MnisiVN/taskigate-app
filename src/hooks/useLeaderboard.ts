import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { queryKeys } from "@/lib/queryKeys";

export type TimePeriod = "day" | "week" | "month" | "year" | "all";

interface LeaderboardEntry {
  user_id: string;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
  rating: number | null;
  total_reviews: number | null;
  total_earned: number;
  completed_tasks: number;
  rank: number;
}

export const useLeaderboard = (timePeriod: TimePeriod = "week", limit: number = 20) => {
  return useQuery({
    queryKey: [...queryKeys.leaderboard.byPeriod(timePeriod), limit],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_leaderboard", {
        time_period: timePeriod,
        limit_count: limit,
      });

      if (error) {
        console.error("Error fetching leaderboard:", error);
        throw error;
      }

      return (data as LeaderboardEntry[]) || [];
    },
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
};
