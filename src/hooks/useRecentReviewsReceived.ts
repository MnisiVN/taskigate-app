import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { queryKeys } from "@/lib/queryKeys";

interface ReviewWithRater {
  id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  context_id: string;
  rater_first_name: string | null;
  rater_last_name: string | null;
  rater_avatar_url: string | null;
  task_title: string | null;
}

export const useRecentReviewsReceived = (userId: string | undefined, limit: number = 5) => {
  return useQuery({
    queryKey: [...queryKeys.reviews.recent(userId || ''), limit],
    queryFn: async (): Promise<ReviewWithRater[]> => {
      if (!userId) return [];

      // Get reviews where user is the ratee (received reviews)
      const { data: reviews, error: reviewsError } = await supabase
        .from("reviews")
        .select("id, rating, comment, created_at, context_id, rater_id")
        .eq("ratee_id", userId)
        .eq("context_type", "task")
        .order("created_at", { ascending: false })
        .limit(limit);

      if (reviewsError) throw reviewsError;
      if (!reviews || reviews.length === 0) return [];

      // Get unique rater IDs and fetch their profiles separately
      const raterIds = [...new Set(reviews.map(r => r.rater_id))];
      const { data: raterProfiles } = await supabase
        .from("profiles")
        .select("user_id, first_name, last_name, avatar_url")
        .in("user_id", raterIds);

      const profileMap = new Map(
        raterProfiles?.map(p => [p.user_id, p]) || []
      );

      // Get task titles for context
      const taskIds = reviews.map(r => r.context_id);
      const { data: tasks } = await supabase
        .from("tasks")
        .select("id, title")
        .in("id", taskIds);

      const taskMap = new Map(tasks?.map(t => [t.id, t.title]) || []);

      return reviews.map(review => {
        const raterProfile = profileMap.get(review.rater_id);
        return {
          id: review.id,
          rating: review.rating,
          comment: review.comment,
          created_at: review.created_at,
          context_id: review.context_id,
          rater_first_name: raterProfile?.first_name || null,
          rater_last_name: raterProfile?.last_name || null,
          rater_avatar_url: raterProfile?.avatar_url || null,
          task_title: taskMap.get(review.context_id) || null,
        };
      });
    },
    enabled: !!userId,
    staleTime: 1000 * 60 * 5,
  });
};
