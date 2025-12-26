import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { startOfMonth, endOfMonth } from "date-fns";
import { queryKeys } from "@/lib/queryKeys";

export const useMonthlyStats = (userId: string | undefined) => {
  return useQuery({
    queryKey: queryKeys.monthlyStats.byUser(userId || ''),
    queryFn: async () => {
      if (!userId) return null;

      const now = new Date();
      const monthStart = startOfMonth(now).toISOString();
      const monthEnd = endOfMonth(now).toISOString();

      // Get completed tasks this month
      const { data: completedTasks, error: tasksError } = await supabase
        .from("tasks")
        .select("id, budget")
        .eq("client_id", userId)
        .eq("status", "completed")
        .gte("updated_at", monthStart)
        .lte("updated_at", monthEnd);

      if (tasksError) throw tasksError;

      // Get reviews given this month
      const { data: reviewsGiven, error: reviewsError } = await supabase
        .from("reviews")
        .select("rating")
        .eq("rater_id", userId)
        .gte("created_at", monthStart)
        .lte("created_at", monthEnd);

      if (reviewsError) throw reviewsError;

      const totalSpent = completedTasks?.reduce((sum, t) => sum + (t.budget || 0), 0) || 0;
      const tasksCompleted = completedTasks?.length || 0;
      const avgRating = reviewsGiven?.length 
        ? (reviewsGiven.reduce((sum, r) => sum + r.rating, 0) / reviewsGiven.length).toFixed(1)
        : null;

      return {
        totalSpent,
        tasksCompleted,
        avgRatingGiven: avgRating,
        reviewsCount: reviewsGiven?.length || 0,
      };
    },
    enabled: !!userId,
    staleTime: 1000 * 60 * 5,
  });
};
