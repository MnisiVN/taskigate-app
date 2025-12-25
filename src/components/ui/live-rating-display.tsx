import { Star } from "lucide-react";
import { useLiveRating } from "@/hooks/useLiveRating";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface LiveRatingDisplayProps {
  userId: string | undefined | null;
  size?: "sm" | "md" | "lg";
  showReviewCount?: boolean;
  className?: string;
  fallbackText?: string;
}

/**
 * A reusable component that displays a user's live rating calculated from the reviews table.
 * This ensures consistent and accurate rating display across the app.
 */
export const LiveRatingDisplay = ({
  userId,
  size = "sm",
  showReviewCount = true,
  className,
  fallbackText = "New",
}: LiveRatingDisplayProps) => {
  const { data: liveRating, isLoading } = useLiveRating(userId);

  const sizeClasses = {
    sm: {
      container: "text-xs",
      star: "h-3 w-3",
    },
    md: {
      container: "text-sm",
      star: "h-3.5 w-3.5",
    },
    lg: {
      container: "text-base",
      star: "h-4 w-4",
    },
  };

  if (isLoading) {
    return <Skeleton className={cn("h-4 w-16", className)} />;
  }

  const hasRating = liveRating && liveRating.totalReviews > 0;

  return (
    <div className={cn("flex items-center gap-1", sizeClasses[size].container, className)}>
      <Star className={cn(sizeClasses[size].star, "text-warning fill-warning")} />
      {hasRating ? (
        <>
          <span className="font-medium">{liveRating.rating.toFixed(1)}</span>
          {showReviewCount && (
            <span className="text-muted-foreground">
              ({liveRating.totalReviews})
            </span>
          )}
        </>
      ) : (
        <span className="text-muted-foreground">{fallbackText}</span>
      )}
    </div>
  );
};
