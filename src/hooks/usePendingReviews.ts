import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { queryKeys } from "@/lib/queryKeys";

interface PendingReview {
  task_id: string;
  task_title: string;
  task_budget: number;
  completed_at: string;
  tasker_id: string;
  tasker_first_name: string | null;
  tasker_last_name: string | null;
  tasker_avatar_url: string | null;
}

export const usePendingReviews = (userId: string | undefined, limit: number = 5) => {
  return useQuery({
    queryKey: [...queryKeys.reviews.pending(userId || ''), limit],
    queryFn: async () => {
      if (!userId) return [];

      // Get completed tasks where user is client
      const { data: completedTasks, error: tasksError } = await supabase
        .from('tasks')
        .select(`
          id,
          title,
          budget,
          updated_at,
          accepted_bid_id,
          bids!fk_tasks_accepted_bid!inner (
            tasker_id,
            profiles:tasker_id (
              first_name,
              last_name,
              avatar_url
            )
          )
        `)
        .eq('client_id', userId)
        .eq('status', 'completed')
        .order('updated_at', { ascending: false })
        .limit(20);

      if (tasksError) throw tasksError;
      if (!completedTasks || completedTasks.length === 0) return [];

      // Get reviews user has already given
      const { data: existingReviews, error: reviewsError } = await supabase
        .from('reviews')
        .select('context_id')
        .eq('rater_id', userId)
        .eq('context_type', 'task');

      if (reviewsError) throw reviewsError;

      const reviewedTaskIds = new Set(existingReviews?.map(r => r.context_id) || []);

      // Filter to tasks not yet reviewed
      const pendingReviews: PendingReview[] = completedTasks
        .filter(task => !reviewedTaskIds.has(task.id))
        .slice(0, limit)
        .map(task => {
          const bid = task.bids as any;
          const taskerProfile = bid?.profiles;
          return {
            task_id: task.id,
            task_title: task.title,
            task_budget: task.budget,
            completed_at: task.updated_at,
            tasker_id: bid?.tasker_id || '',
            tasker_first_name: taskerProfile?.first_name || null,
            tasker_last_name: taskerProfile?.last_name || null,
            tasker_avatar_url: taskerProfile?.avatar_url || null,
          };
        });

      return pendingReviews;
    },
    enabled: !!userId,
    staleTime: 1000 * 60 * 5,
  });
};
