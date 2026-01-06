import { useState, useEffect } from "react";
import { useFormMode } from "@/contexts/FormModeContext";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Star, Loader2 } from "lucide-react";
import confetti from "canvas-confetti";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

const triggerCelebration = () => {
  // Fire confetti from both sides
  const count = 200;
  const defaults = {
    origin: { y: 0.7 },
    zIndex: 9999,
  };

  function fire(particleRatio: number, opts: confetti.Options) {
    confetti({
      ...defaults,
      ...opts,
      particleCount: Math.floor(count * particleRatio),
    });
  }

  // Burst from left
  fire(0.25, { spread: 26, startVelocity: 55, origin: { x: 0.2, y: 0.7 } });
  fire(0.2, { spread: 60, origin: { x: 0.2, y: 0.7 } });
  fire(0.35, { spread: 100, decay: 0.91, scalar: 0.8, origin: { x: 0.2, y: 0.7 } });
  fire(0.1, { spread: 120, startVelocity: 25, decay: 0.92, scalar: 1.2, origin: { x: 0.2, y: 0.7 } });

  // Burst from right
  fire(0.25, { spread: 26, startVelocity: 55, origin: { x: 0.8, y: 0.7 } });
  fire(0.2, { spread: 60, origin: { x: 0.8, y: 0.7 } });
  fire(0.35, { spread: 100, decay: 0.91, scalar: 0.8, origin: { x: 0.8, y: 0.7 } });
  fire(0.1, { spread: 120, startVelocity: 25, decay: 0.92, scalar: 1.2, origin: { x: 0.8, y: 0.7 } });
};

interface TaskerInfo {
  user_id: string;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
}

interface ReviewSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  taskId: string;
  taskTitle: string;
  tasker: TaskerInfo;
  onComplete?: () => void;
}

export function ReviewSheet({
  open,
  onOpenChange,
  taskId,
  taskTitle,
  tasker,
  onComplete,
}: ReviewSheetProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { registerForm } = useFormMode();
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [comment, setComment] = useState("");

  // Register form when sheet is open to prevent disruptive refetches
  useEffect(() => {
    if (open) {
      const unregister = registerForm();
      return unregister;
    }
  }, [open, registerForm]);

  const submitReviewMutation = useMutation({
    mutationFn: async () => {
      if (!user?.id || !tasker.user_id) throw new Error("Invalid user");

      const { error } = await supabase.from("reviews").insert({
        rater_id: user.id,
        ratee_id: tasker.user_id,
        rating,
        comment: comment.trim() || null,
        context_id: taskId,
        context_type: "task",
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks-to-review"] });
      queryClient.invalidateQueries({ queryKey: ["pending-reviews"] });
      
      // Trigger celebration for 5-star reviews
      if (rating === 5) {
        triggerCelebration();
        toast.success("Amazing! Thanks for the 5-star review! 🎉");
      } else {
        toast.success("Thanks for your feedback!");
      }
      
      handleClose();
      onComplete?.();
    },
    onError: () => {
      toast.error("Failed to submit review. Please try again.");
    },
  });

  const handleClose = () => {
    setRating(0);
    setHoveredRating(0);
    setComment("");
    onOpenChange(false);
  };

  const handleSkip = () => {
    handleClose();
    onComplete?.();
  };

  const handleSubmit = () => {
    if (rating === 0) {
      toast.error("Please select a rating");
      return;
    }
    submitReviewMutation.mutate();
  };

  const displayRating = hoveredRating || rating;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="fullscreen" className="flex flex-col items-center justify-center px-4 py-8 overflow-y-auto">
        <SheetHeader className="text-center mb-6">
          <SheetTitle className="text-2xl">How was your experience?</SheetTitle>
          <SheetDescription className="text-base">
            Rate {tasker.first_name || "the tasker"} for "{taskTitle}"
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-col items-center gap-6 w-full max-w-md px-2">
          {/* Tasker Avatar */}
          <Avatar className="h-20 w-20 border-2 border-border">
            <AvatarImage
              src={tasker.avatar_url || undefined}
              alt={`${tasker.first_name} ${tasker.last_name}`}
            />
            <AvatarFallback className="text-xl">
              {tasker.first_name?.[0]}
              {tasker.last_name?.[0]}
            </AvatarFallback>
          </Avatar>

          {/* Star Rating */}
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                onClick={() => setRating(star)}
                onMouseEnter={() => setHoveredRating(star)}
                onMouseLeave={() => setHoveredRating(0)}
                className="transition-transform hover:scale-110 active:scale-95"
                disabled={submitReviewMutation.isPending}
              >
                <Star
                  className={`h-10 w-10 transition-colors ${
                    displayRating >= star
                      ? "fill-yellow-400 text-yellow-400"
                      : "text-muted-foreground"
                  }`}
                />
              </button>
            ))}
          </div>

          {/* Comment */}
          <div className="w-full space-y-1">
            <Textarea
              placeholder="Share your experience (optional)..."
              value={comment}
              onChange={(e) => setComment(e.target.value.slice(0, 1000))}
              className="min-h-[100px] resize-none"
              disabled={submitReviewMutation.isPending}
              maxLength={1000}
            />
            <p className="text-xs text-muted-foreground text-right">
              {comment.length}/1000
            </p>
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-3 w-full">
            <Button
              onClick={handleSubmit}
              disabled={rating === 0 || submitReviewMutation.isPending}
              className="w-full"
              size="lg"
            >
              {submitReviewMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                "Submit Review"
              )}
            </Button>
            <Button
              variant="ghost"
              onClick={handleSkip}
              disabled={submitReviewMutation.isPending}
              className="w-full text-muted-foreground"
            >
              Skip for now
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
