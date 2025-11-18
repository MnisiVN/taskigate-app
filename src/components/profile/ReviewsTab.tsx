import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Star, MessageSquare } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";

interface Review {
  id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  rater_profile: {
    first_name: string | null;
    last_name: string | null;
    avatar_url: string | null;
  };
  task: {
    title: string;
  } | null;
}

export const ReviewsTab = () => {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    averageRating: 0,
    totalReviews: 0,
    ratingBreakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
  });

  useEffect(() => {
    loadReviews();
  }, []);

  const loadReviews = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const { data, error } = await supabase
        .from("reviews")
        .select(`
          *,
          rater_profile:rater_id (
            first_name,
            last_name,
            avatar_url
          )
        `)
        .eq("ratee_id", session.user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;

      // Fetch task details for each review
      const reviewsWithTasks = await Promise.all(
        (data || []).map(async (review) => {
          if (review.context_type === "task") {
            const { data: task } = await supabase
              .from("tasks")
              .select("title")
              .eq("id", review.context_id)
              .single();
            return { ...review, task };
          }
          return { ...review, task: null };
        })
      );

      setReviews(reviewsWithTasks as any);

      // Calculate stats
      if (data && data.length > 0) {
        const total = data.length;
        const sum = data.reduce((acc, r) => acc + r.rating, 0);
        const avg = sum / total;

        const breakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
        data.forEach((r) => {
          breakdown[r.rating as keyof typeof breakdown]++;
        });

        setStats({
          averageRating: avg,
          totalReviews: total,
          ratingBreakdown: breakdown,
        });
      }
    } catch (error) {
      console.error("Error loading reviews:", error);
    } finally {
      setLoading(false);
    }
  };

  const renderStars = (rating: number) => {
    return (
      <div className="flex gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`h-4 w-4 ${
              star <= rating
                ? "fill-yellow-400 text-yellow-400"
                : "text-muted-foreground"
            }`}
          />
        ))}
      </div>
    );
  };

  const renderRatingBar = (count: number, total: number) => {
    const percentage = total > 0 ? (count / total) * 100 : 0;
    return (
      <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
        <div
          className="h-full bg-yellow-400"
          style={{ width: `${percentage}%` }}
        />
      </div>
    );
  };

  if (loading) {
    return (
      <div className="space-y-6">
      <div className="space-y-6">
        {/* Rating overview */}
        <Card className="p-6">
          <div className="space-y-4">
            <Skeleton className="h-6 w-32" />
            <div className="flex items-center gap-6">
              <div className="space-y-2">
                <Skeleton className="h-12 w-20" />
                <Skeleton className="h-4 w-16" />
              </div>
              <div className="flex-1 space-y-2">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Skeleton className="h-4 w-12" />
                    <Skeleton className="h-2 flex-1" />
                    <Skeleton className="h-4 w-8" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>
        
        {/* Recent reviews */}
        <Card className="p-6">
          <Skeleton className="h-6 w-32 mb-6" />
          <div className="space-y-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="space-y-3">
                <div className="flex items-start gap-3">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-16 w-full" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Rating Overview */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-6">Rating Overview</h2>
        <div className="grid md:grid-cols-2 gap-8">
          {/* Average Rating */}
          <div className="text-center">
            <div className="text-5xl font-bold mb-2">{stats.averageRating.toFixed(1)}</div>
            <div className="flex justify-center mb-2">{renderStars(Math.round(stats.averageRating))}</div>
            <p className="text-sm text-muted-foreground">
              Based on {stats.totalReviews} {stats.totalReviews === 1 ? "review" : "reviews"}
            </p>
          </div>

          {/* Rating Breakdown */}
          <div className="space-y-2">
            {[5, 4, 3, 2, 1].map((rating) => (
              <div key={rating} className="flex items-center gap-3">
                <span className="text-sm font-medium w-8">{rating} ★</span>
                {renderRatingBar(
                  stats.ratingBreakdown[rating as keyof typeof stats.ratingBreakdown],
                  stats.totalReviews
                )}
                <span className="text-sm text-muted-foreground w-8">
                  {stats.ratingBreakdown[rating as keyof typeof stats.ratingBreakdown]}
                </span>
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* Reviews List */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-6">Recent Reviews</h2>
        {reviews.length === 0 ? (
          <div className="text-center py-12">
            <MessageSquare className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">No Reviews Yet</h3>
            <p className="text-muted-foreground">
              Complete tasks to start receiving reviews from clients
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {reviews.map((review) => {
              const raterName = review.rater_profile
                ? `${review.rater_profile.first_name || ""} ${review.rater_profile.last_name || ""}`.trim()
                : "Anonymous";
              const initials = review.rater_profile
                ? `${review.rater_profile.first_name?.charAt(0) || ""}${review.rater_profile.last_name?.charAt(0) || ""}`.toUpperCase()
                : "?";

              return (
                <div key={review.id} className="border-b last:border-0 pb-6 last:pb-0">
                  <div className="flex items-start gap-4">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={review.rater_profile?.avatar_url || ""} />
                      <AvatarFallback className="bg-primary/10 text-primary">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4 mb-2">
                        <div>
                          <p className="font-semibold">{raterName}</p>
                          <p className="text-sm text-muted-foreground">
                            {format(new Date(review.created_at), "MMM d, yyyy")}
                          </p>
                        </div>
                        {renderStars(review.rating)}
                      </div>
                      {review.task && (
                        <p className="text-sm text-muted-foreground mb-2">
                          Task: {review.task.title}
                        </p>
                      )}
                      {review.comment && (
                        <p className="text-sm leading-relaxed">{review.comment}</p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
};
