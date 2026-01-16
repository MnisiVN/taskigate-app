import { Heart, Tag, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFavoriteTasks } from "@/hooks/useFavoriteTasks";
import { useAuth } from "@/contexts/AuthContext";

interface TaskTitleSectionProps {
  taskId: string;
  title: string;
  category?: string;
  subcategory?: string;
  totalBidCount?: number;
  clientRating?: number;
  clientReviewCount?: number;
  budget?: string;
  originalBudget?: string;
  acceptedBidAmount?: number | null;
  onShare?: () => void;
  onCategoryClick?: () => void;
}

export const TaskTitleSection = ({
  taskId,
  title,
  category,
  subcategory,
  totalBidCount = 0,
  clientRating,
  clientReviewCount,
  budget,
  originalBudget,
  acceptedBidAmount,
  onShare,
  onCategoryClick
}: TaskTitleSectionProps) => {
  const { user } = useAuth();
  const { isFavorite, toggleFavorite, isPending } = useFavoriteTasks();
  
  const isLiked = isFavorite(taskId);

  // Determine if we should show "Budget vs Agreed" format
  const hasAcceptedBid = acceptedBidAmount != null && acceptedBidAmount > 0;
  const showBudgetComparison = hasAcceptedBid && originalBudget && originalBudget !== budget;

  const handleLikeClick = () => {
    if (!user) {
      onShare?.();
      return;
    }
    toggleFavorite(taskId);
  };

  return (
    <div>
      {/* Title Row */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1">
          <h1 className="text-lg font-bold text-foreground leading-tight">
            {title}
          </h1>
          {/* Category Link */}
          {(category || subcategory) && (
            <button onClick={onCategoryClick} className="mt-1 text-sm font-medium text-primary hover:underline flex items-center gap-1">
              <Tag className="h-3 w-3" />
              {subcategory || category}
            </button>
          )}
        </div>
        <Button 
          variant="outline" 
          size="icon" 
          className="shrink-0 h-10 w-10 border-border bg-transparent text-muted-foreground hover:text-primary hover:bg-muted/50" 
          onClick={handleLikeClick}
          disabled={isPending}
        >
          <Heart className={`h-7 w-7 transition-colors ${isLiked ? "fill-primary text-primary" : ""}`} />
        </Button>
      </div>

      {/* Stats Row */}
      <div className="flex items-end justify-between text-sm mt-3 p-3 bg-muted/50 rounded-xl">
        {/* Left Column - Rating and Bid Count */}
        <div className="flex flex-col gap-1">
          {clientRating && (
            <div className="flex items-center gap-1">
              <Star className="h-4 w-4 text-warning fill-warning" />
              <span className="font-medium text-foreground">{clientRating.toFixed(1)}</span>
              {clientReviewCount !== undefined && (
                <span className="text-muted-foreground">
                  ({clientReviewCount} {clientReviewCount === 1 ? "review" : "reviews"})
                </span>
              )}
            </div>
          )}
          <span className="font-medium text-primary text-sm">
            {totalBidCount} {totalBidCount === 1 ? "offer" : "offers"}
          </span>
        </div>

        {/* Right Column - Budget Display */}
        {budget && (
          <div className="text-right">
            {showBudgetComparison ? (
              <div className="flex flex-col items-end gap-0.5">
                <span className="text-xs text-muted-foreground line-through">{originalBudget}</span>
                <span className="text-xl font-bold text-success">R{acceptedBidAmount?.toLocaleString()}</span>
                <span className="text-[10px] text-muted-foreground font-medium">Agreed</span>
              </div>
            ) : (
              <span className="text-xl font-bold text-foreground">{budget}</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
