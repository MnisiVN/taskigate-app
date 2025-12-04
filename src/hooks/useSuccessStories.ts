import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface SuccessStory {
  id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  task_title: string;
  task_category: string | null;
  client_first_name: string | null;
  client_avatar: string | null;
  tasker_first_name: string | null;
  tasker_avatar: string | null;
}

export const useSuccessStories = (limit: number = 5) => {
  return useQuery({
    queryKey: ['success-stories', limit],
    queryFn: async () => {
      // Get high-rated reviews with comments
      const { data: reviews, error } = await supabase
        .from('reviews')
        .select(`
          id,
          rating,
          comment,
          created_at,
          context_id,
          rater_id,
          ratee_id
        `)
        .eq('context_type', 'task')
        .gte('rating', 4)
        .not('comment', 'is', null)
        .order('created_at', { ascending: false })
        .limit(limit * 2); // Get more to filter

      if (error) throw error;
      if (!reviews || reviews.length === 0) return [];

      // Get task details
      const taskIds = [...new Set(reviews.map(r => r.context_id))];
      const { data: tasks } = await supabase
        .from('tasks')
        .select('id, title, category')
        .in('id', taskIds);

      // Get profile details for raters and ratees
      const userIds = [...new Set([
        ...reviews.map(r => r.rater_id),
        ...reviews.map(r => r.ratee_id)
      ])];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, first_name, avatar_url')
        .in('user_id', userIds);

      // Combine the data
      const stories: SuccessStory[] = reviews
        .filter(r => r.comment && r.comment.length > 20) // Only meaningful comments
        .slice(0, limit)
        .map(review => {
          const task = tasks?.find(t => t.id === review.context_id);
          const client = profiles?.find(p => p.user_id === review.rater_id);
          const tasker = profiles?.find(p => p.user_id === review.ratee_id);

          return {
            id: review.id,
            rating: review.rating,
            comment: review.comment,
            created_at: review.created_at,
            task_title: task?.title || 'Task',
            task_category: task?.category,
            client_first_name: client?.first_name,
            client_avatar: client?.avatar_url,
            tasker_first_name: tasker?.first_name,
            tasker_avatar: tasker?.avatar_url,
          };
        });

      return stories;
    },
    staleTime: 5 * 60 * 1000,
  });
};
