import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Star, ArrowLeft, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { ResponsiveShell } from "@/components/layout/ResponsiveShell";

interface TaskToReview {
  id: string;
  title: string;
  description: string;
  budget: number;
  completed_at: string;
  tasker: {
    user_id: string;
    first_name: string;
    last_name: string;
    avatar_url: string | null;
  };
}

const Reviews = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [comments, setComments] = useState<Record<string, string>>({});
  
  const { data: tasksToReview, isLoading } = useQuery({
    queryKey: ['tasks-to-review', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];

      // Get completed tasks where user is client
      const { data: completedTasks, error: tasksError } = await supabase
        .from('tasks')
        .select(`
          id,
          title,
          description,
          budget,
          updated_at,
          accepted_bid_id,
          bids!fk_tasks_accepted_bid(tasker_id)
        `)
        .eq('client_id', user.id)
        .eq('status', 'completed')
        .not('accepted_bid_id', 'is', null);

      if (tasksError) throw tasksError;
      if (!completedTasks || completedTasks.length === 0) return [];

      // Get existing reviews
      const { data: existingReviews, error: reviewsError } = await supabase
        .from('reviews')
        .select('context_id')
        .eq('rater_id', user.id)
        .eq('context_type', 'task');

      if (reviewsError) throw reviewsError;

      const reviewedTaskIds = new Set(existingReviews?.map(r => r.context_id) || []);

      // Filter out already reviewed tasks
      const unreviewedTasks = completedTasks.filter(task => !reviewedTaskIds.has(task.id));
      if (unreviewedTasks.length === 0) return [];

      // Get tasker IDs and fetch profiles using RPC
      const taskerIds = unreviewedTasks
        .map(task => (task.bids as any)?.tasker_id)
        .filter(Boolean);
      
      if (taskerIds.length === 0) return [];

      const { data: profiles, error: profilesError } = await supabase
        .rpc('get_public_profiles', { profile_user_ids: taskerIds });

      if (profilesError) {
        console.error('Error fetching profiles:', profilesError);
        throw profilesError;
      }

      const profileMap = new Map(profiles?.map((p: any) => [p.user_id, p]) || []);

      return unreviewedTasks.map(task => {
        const bid = task.bids as any;
        const taskerProfile = profileMap.get(bid?.tasker_id) as { first_name?: string; last_name?: string; avatar_url?: string } | undefined;
        return {
          id: task.id,
          title: task.title,
          description: task.description,
          budget: task.budget,
          completed_at: task.updated_at,
          tasker: {
            user_id: bid?.tasker_id || '',
            first_name: taskerProfile?.first_name || 'Unknown',
            last_name: taskerProfile?.last_name || '',
            avatar_url: taskerProfile?.avatar_url || null
          }
        };
      }) as TaskToReview[];
    },
    enabled: !!user?.id,
  });

  const submitReviewMutation = useMutation({
    mutationFn: async ({ taskId, rating, comment }: { taskId: string; rating: number; comment: string }) => {
      const task = tasksToReview?.find(t => t.id === taskId);
      if (!task || !user?.id) throw new Error('Invalid task or user');

      const { error } = await supabase
        .from('reviews')
        .insert({
          rater_id: user.id,
          ratee_id: task.tasker.user_id,
          rating,
          comment,
          context_id: taskId,
          context_type: 'task'
        });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks-to-review'] });
      toast.success('Review submitted successfully!');
    },
    onError: () => {
      toast.error('Failed to submit review. Please try again.');
    }
  });

  const handleRatingClick = (taskId: string, star: number) => {
    setRatings(prev => ({ ...prev, [taskId]: star }));
  };

  const handleSubmitReview = (taskId: string) => {
    const rating = ratings[taskId];
    const comment = comments[taskId] || '';

    if (!rating) {
      toast.error('Please select a rating');
      return;
    }

    submitReviewMutation.mutate({ taskId, rating, comment });
  };

  return (
    <ResponsiveShell hideBottomNav>
      <div className="min-h-screen bg-background">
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
            <span className="text-base font-normal text-foreground">Rate Your Taskers</span>
          </div>
        </div>

        {/* Desktop Header */}
        <div className="hidden lg:block border-b border-border bg-card px-6 py-4">
          <h1 className="text-2xl font-bold text-foreground">Reviews</h1>
          <p className="text-sm text-muted-foreground mt-1">Rate your completed tasks and taskers</p>
        </div>
        
        <main className="px-4 py-6 lg:px-6 lg:py-6">
          <div className="max-w-4xl mx-auto">
            {isLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : tasksToReview && tasksToReview.length > 0 ? (
              <div className="space-y-4 lg:grid lg:grid-cols-2 lg:gap-6 lg:space-y-0">
                {tasksToReview.map((task) => (
                  <Card key={task.id} className="p-4">
                    <div className="flex items-start gap-4 mb-4">
                      <div className="w-12 h-12 rounded-full overflow-hidden border border-border flex-shrink-0">
                        <img 
                          src={task.tasker.avatar_url || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100"} 
                          alt={task.tasker.first_name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-foreground">{task.title}</h3>
                        <p className="text-sm text-muted-foreground">
                          Completed by {task.tasker.first_name} {task.tasker.last_name}
                        </p>
                        <p className="text-sm text-muted-foreground">R{task.budget}</p>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <label className="text-sm font-medium text-foreground mb-2 block">
                          Rate this tasker
                        </label>
                        <div className="flex gap-2">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              onClick={() => handleRatingClick(task.id, star)}
                              className="transition-transform hover:scale-110"
                            >
                              <Star
                                className={`h-8 w-8 ${
                                  (ratings[task.id] || 0) >= star
                                    ? 'fill-yellow-400 text-yellow-400'
                                    : 'text-muted-foreground'
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="text-sm font-medium text-foreground mb-2 block">
                          Leave a comment (optional)
                        </label>
                        <Textarea
                          placeholder="Share your experience with this tasker..."
                          value={comments[task.id] || ''}
                          onChange={(e) => setComments(prev => ({ ...prev, [task.id]: e.target.value }))}
                          className="min-h-[100px]"
                        />
                      </div>

                      <Button
                        onClick={() => handleSubmitReview(task.id)}
                        disabled={!ratings[task.id] || submitReviewMutation.isPending}
                        className="w-full"
                      >
                        {submitReviewMutation.isPending ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Submitting...
                          </>
                        ) : (
                          'Submit Review'
                        )}
                      </Button>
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
                <h3 className="text-lg font-semibold mb-2">No Tasks to Review</h3>
                <p className="text-muted-foreground">
                  You don't have any completed tasks that need reviews.
                </p>
              </Card>
            )}
          </div>
        </main>
      </div>
    </ResponsiveShell>
  );
};

export default Reviews;