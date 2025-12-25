import { ArrowLeft, Star, User } from "lucide-react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { ResponsiveShell } from "@/components/layout/ResponsiveShell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatDistanceToNow } from "date-fns";
import { MyReviewsPageSkeleton } from "@/components/skeletons/CommonSkeletons";

interface ReviewReceived {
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

const MyReviews = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const { data: reviews, isLoading } = useQuery({
    queryKey: ['my-reviews-received', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];

      // Get reviews where user is the ratee (received reviews)
      const { data: reviewsData, error } = await supabase
        .from('reviews')
        .select('id, rating, comment, created_at, context_id, rater_id')
        .eq('ratee_id', user.id)
        .eq('context_type', 'task')
        .order('created_at', { ascending: false });

      if (error) throw error;
      if (!reviewsData || reviewsData.length === 0) return [];

      // Get unique rater IDs and fetch their profiles separately
      const raterIds = [...new Set(reviewsData.map(r => r.rater_id))];
      const { data: raterProfiles } = await supabase
        .from('profiles')
        .select('user_id, first_name, last_name, avatar_url')
        .in('user_id', raterIds);

      const profileMap = new Map(
        raterProfiles?.map(p => [p.user_id, p]) || []
      );

      // Get task titles for context
      const taskIds = reviewsData.map(r => r.context_id);
      const { data: tasks } = await supabase
        .from('tasks')
        .select('id, title')
        .in('id', taskIds);

      const taskMap = new Map(tasks?.map(t => [t.id, t.title]) || []);

      return reviewsData.map(review => {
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
      }) as ReviewReceived[];
    },
    enabled: !!user?.id,
  });

  const averageRating = reviews && reviews.length > 0
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : null;

  if (isLoading) {
    return (
      <ResponsiveShell hideBottomNav>
        <MyReviewsPageSkeleton />
      </ResponsiveShell>
    );
  }

  return (
    <ResponsiveShell hideBottomNav>
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        className="min-h-screen bg-background"
      >
        {/* Mobile Header */}
        <div className="bg-background border-b border-border sticky top-0 z-10 lg:hidden">
          <div className="flex items-center gap-2 p-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(-1)}
              className="shrink-0 h-9 w-9"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <span className="text-base font-normal text-foreground">My Reviews</span>
          </div>
        </div>

        {/* Desktop Header */}
        <div className="hidden lg:block border-b border-border bg-card px-6 py-4">
          <h1 className="text-2xl font-bold text-foreground">My Reviews</h1>
          <p className="text-sm text-muted-foreground mt-1">Reviews you've received from clients</p>
        </div>

        <main className="px-4 py-6 lg:px-6 lg:py-6">
          <div className="max-w-4xl mx-auto">
            {/* Summary Card */}
            {reviews && reviews.length > 0 && (
              <Card className="p-4 mb-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Average Rating</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Star className="w-6 h-6 text-amber-500 fill-amber-500" />
                      <span className="text-2xl font-bold text-foreground">{averageRating}</span>
                      <span className="text-muted-foreground">/ 5.0</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">Total Reviews</p>
                    <p className="text-2xl font-bold text-foreground mt-1">{reviews.length}</p>
                  </div>
                </div>
              </Card>
            )}

            {reviews && reviews.length > 0 ? (
              <div className="space-y-3">
                {reviews.map((review) => (
                  <Card 
                    key={review.id} 
                    className="p-4 hover:shadow-md transition-shadow cursor-pointer"
                    onClick={() => review.context_id && navigate(`/tasks/${review.context_id}`)}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-full overflow-hidden bg-muted flex-shrink-0">
                        {review.rater_avatar_url ? (
                          <img 
                            src={review.rater_avatar_url} 
                            alt="" 
                            className="w-full h-full object-cover" 
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <User className="w-5 h-5 text-muted-foreground" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-semibold text-foreground text-sm">
                            {review.rater_first_name || "Client"} {review.rater_last_name?.charAt(0) || ""}.
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(review.created_at), { addSuffix: true })}
                          </span>
                        </div>
                        <div className="flex items-center gap-0.5 mb-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`w-3.5 h-3.5 ${
                                star <= review.rating
                                  ? 'text-amber-500 fill-amber-500'
                                  : 'text-muted-foreground'
                              }`}
                            />
                          ))}
                        </div>
                        {review.task_title && (
                          <p className="text-xs text-muted-foreground mb-1">
                            Task: {review.task_title}
                          </p>
                        )}
                        {review.comment && (
                          <p className="text-sm text-foreground mt-1">{review.comment}</p>
                        )}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="p-12 text-center">
                <div className="flex justify-center mb-4">
                  <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
                    <Star className="h-8 w-8 text-primary" />
                  </div>
                </div>
                <h3 className="text-lg font-semibold mb-2">No Reviews Yet</h3>
                <p className="text-muted-foreground">
                  Complete tasks to start receiving reviews from clients.
                </p>
              </Card>
            )}
          </div>
        </main>
      </motion.div>
    </ResponsiveShell>
  );
};

export default MyReviews;