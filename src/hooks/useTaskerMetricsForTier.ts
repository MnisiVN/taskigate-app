import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface TaskerTierMetrics {
  completionRate: number;  // Percentage 0-100
  rating: number;          // 0-5
  strikes: number;         // Count of strikes (disputes lost)
}

/**
 * Fetches metrics needed for tier calculation:
 * - Completion rate: (completed tasks) / (completed + cancelled + disputed tasks where tasker was assigned)
 * - Rating: from profile
 * - Strikes: count of disputes where tasker was the "losing" party (resolved against them)
 */
export const useTaskerMetricsForTier = (userId: string | undefined) => {
  return useQuery({
    queryKey: ["tasker-tier-metrics", userId],
    queryFn: async (): Promise<TaskerTierMetrics> => {
      if (!userId) {
        return { completionRate: 100, rating: 5.0, strikes: 0 };
      }

      // Fetch profile for rating
      const { data: profile } = await supabase
        .from("profiles")
        .select("rating")
        .eq("user_id", userId)
        .single();

      const rating = profile?.rating ?? 5.0;

      // Fetch tasks where this user was the assigned tasker
      // We need to find tasks where the accepted_bid belongs to this tasker
      const { data: taskerBids } = await supabase
        .from("bids")
        .select("id, task_id, status")
        .eq("tasker_id", userId)
        .eq("status", "accepted");

      if (!taskerBids || taskerBids.length === 0) {
        // New tasker with no completed tasks yet - give benefit of doubt
        return { completionRate: 100, rating, strikes: 0 };
      }

      const taskIds = taskerBids.map(b => b.task_id);

      // Fetch tasks for these bids
      const { data: tasks } = await supabase
        .from("tasks")
        .select("id, status")
        .in("id", taskIds);

      if (!tasks || tasks.length === 0) {
        return { completionRate: 100, rating, strikes: 0 };
      }

      // Calculate completion rate
      // Completed = tasks with status 'completed'
      // Failed = tasks with status 'cancelled', 'cancelled_pending_refund', 'disputed' (if resolved against tasker)
      const completedTasks = tasks.filter(t => t.status === "completed").length;
      const cancelledTasks = tasks.filter(t => 
        t.status === "cancelled" || t.status === "cancelled_pending_refund"
      ).length;
      
      // Total relevant tasks for completion rate (completed + cancelled)
      // We don't count in_progress, assigned, etc. - only final states
      const totalRelevantTasks = completedTasks + cancelledTasks;
      
      const completionRate = totalRelevantTasks > 0 
        ? Math.round((completedTasks / totalRelevantTasks) * 100)
        : 100; // No completed tasks yet, assume 100%

      // Fetch strikes: disputes where the tasker was involved and the dispute was resolved
      // We count disputes on tasks where this tasker was assigned
      const { data: disputes } = await supabase
        .from("disputes")
        .select("id, status, context_id, resolution")
        .eq("context_type", "task")
        .eq("status", "resolved")
        .in("context_id", taskIds);

      // Count strikes as resolved disputes where resolution indicates tasker was at fault
      // For now, we count all resolved disputes against tasks where they were assigned
      // In a more sophisticated system, you'd check if the resolution favored the client
      const strikes = disputes?.length ?? 0;

      return { completionRate, rating, strikes };
    },
    enabled: !!userId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};
