import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { startOfMonth, addMonths, format } from "date-fns";

export const useMonthlyStats = (userId: string | undefined) => {
  const now = new Date();
  const monthStart = startOfMonth(now);
  const nextMonthStart = startOfMonth(addMonths(now, 1));
  const monthKey = format(now, "yyyy-MM");

  return useQuery({
    queryKey: ["monthly-stats", userId, monthKey],
    queryFn: async () => {
      if (!userId) return null;

      const monthStartISO = monthStart.toISOString();
      const nextMonthStartISO = nextMonthStart.toISOString();

      // 1. Get tasks that were TRULY completed this month using task_status_history
      const { data: completionEvents, error: historyError } = await supabase
        .from("task_status_history")
        .select("task_id")
        .eq("status", "completed")
        .gte("changed_at", monthStartISO)
        .lt("changed_at", nextMonthStartISO);

      if (historyError) {
        console.error("Error fetching task_status_history:", historyError);
        throw historyError;
      }

      // Deduplicate task IDs
      const completedTaskIds = [...new Set(completionEvents?.map(e => e.task_id) || [])];

      // 2. Filter to tasks owned by this client
      let tasksCompleted = 0;
      let totalSpent = 0;

      if (completedTaskIds.length > 0) {
        const { data: clientTasks, error: tasksError } = await supabase
          .from("tasks")
          .select("id, budget")
          .in("id", completedTaskIds)
          .eq("client_id", userId);

        if (tasksError) {
          console.error("Error fetching client tasks:", tasksError);
        } else {
          tasksCompleted = clientTasks?.length || 0;
          totalSpent = clientTasks?.reduce((sum, t) => sum + (t.budget || 0), 0) || 0;
        }
      }

      // 3. Get reviews given this month
      const { data: reviewsGiven, error: reviewsError } = await supabase
        .from("reviews")
        .select("rating")
        .eq("rater_id", userId)
        .gte("created_at", monthStartISO)
        .lt("created_at", nextMonthStartISO);

      if (reviewsError) {
        console.error("Error fetching reviews:", reviewsError);
      }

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
