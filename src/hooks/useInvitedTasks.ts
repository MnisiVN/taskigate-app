import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const useInvitedTasks = (userId: string | undefined) => {
  return useQuery({
    queryKey: ["invited-tasks", userId],
    queryFn: async () => {
      if (!userId) return [];

      // Fetch tasks where user is preferred tasker
      const { data: tasks, error: tasksError } = await supabase
        .from("tasks")
        .select(`
          id,
          title,
          description,
          budget,
          location,
          category_slug,
          is_urgent,
          created_at,
          status,
          profiles:client_id (
            first_name,
            last_name,
            avatar_url
          )
        `)
        .eq("preferred_tasker_id", userId)
        .eq("status", "open")
        .order("created_at", { ascending: false });

      if (tasksError) throw tasksError;
      if (!tasks || tasks.length === 0) return [];

      // Fetch user's existing bids to filter out tasks they've already bid on
      const { data: userBids, error: bidsError } = await supabase
        .from("bids")
        .select("task_id")
        .eq("tasker_id", userId);

      if (bidsError) throw bidsError;

      const biddedTaskIds = new Set(userBids?.map(b => b.task_id) || []);

      // Filter out tasks where user has already submitted a bid
      const uninvitedTasks = tasks.filter(task => !biddedTaskIds.has(task.id));

      return uninvitedTasks.slice(0, 5);
    },
    enabled: !!userId,
    staleTime: 1 * 60 * 1000, // 1 minute - invites are time-sensitive
    gcTime: 5 * 60 * 1000, // 5 minutes
  });
};
