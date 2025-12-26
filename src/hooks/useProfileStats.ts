import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { CACHE_FINANCIAL } from '@/lib/cacheConfig';
import { queryKeys } from '@/lib/queryKeys';

interface ProfileStats {
  stat1: number; // Earned (tasker) or Spent (client)
  stat2: number; // Completed (tasker) or Tasks Posted (client)
  stat3: number; // Rating (tasker) or Completed (client)
}

export const useProfileStats = (userId: string | undefined, role: string | null) => {
  return useQuery({
    queryKey: [...queryKeys.profiles.stats(userId || ''), role],
    queryFn: async (): Promise<ProfileStats> => {
      if (!userId || !role) {
        return { stat1: 0, stat2: 0, stat3: 0 };
      }

      const isTasker = role === 'tasker';

      if (isTasker) {
        // Tasker stats: earnings, completed tasks, rating
        // First get accepted bids for this tasker
        const { data: acceptedBids } = await supabase
          .from('bids')
          .select('task_id')
          .eq('tasker_id', userId)
          .eq('status', 'accepted');

        const taskIds = acceptedBids?.map(b => b.task_id) || [];

        // Get completed tasks from those bids
        const { data: completedTasks } = taskIds.length > 0
          ? await supabase
              .from('tasks')
              .select('id, budget')
              .eq('status', 'completed')
              .in('id', taskIds)
          : { data: [] };

        const totalEarnings = (completedTasks || []).reduce((sum, task) => sum + (task.budget || 0), 0);

        // Get average rating from reviews
        const { data: reviews } = await supabase
          .from('reviews')
          .select('rating')
          .eq('ratee_id', userId);

        const avgRating = reviews && reviews.length > 0
          ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
          : 0;

        return {
          stat1: totalEarnings,
          stat2: completedTasks?.length || 0,
          stat3: avgRating,
        };
      } else {
        // Client stats: total spent, tasks posted, tasks completed
        const { data: allTasks, count: totalPosted } = await supabase
          .from('tasks')
          .select('id, budget, status', { count: 'exact' })
          .eq('client_id', userId);

        const completedTasks = allTasks?.filter(t => t.status === 'completed') || [];
        const totalSpent = completedTasks.reduce((sum, task) => sum + (task.budget || 0), 0);

        return {
          stat1: totalSpent,
          stat2: totalPosted || 0,
          stat3: completedTasks.length,
        };
      }
    },
    enabled: !!userId && !!role,
    ...CACHE_FINANCIAL,
  });
};
