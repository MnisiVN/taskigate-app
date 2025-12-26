import { useState } from "react";
import { Heart, Tag, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
interface TaskTitleSectionProps {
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
  const [isLiked, setIsLiked] = useState(false);

  // Determine if we should show "Budget vs Agreed" format
  const hasAcceptedBid = acceptedBidAmount != null && acceptedBidAmount > 0;
  const showBudgetComparison = hasAcceptedBid && originalBudget && originalBudget !== budget;
  const handleLikeClick = () => {
    setIsLiked(!isLiked);
    onShare?.();
  };
  return <div>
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
        <Button variant="ghost" size="icon" className="shrink-0 h-10 w-10 text-muted-foreground hover:text-primary" onClick={handleLikeClick}>
          <Heart className={`h-8 w-8 transition-colors ${isLiked ? "fill-primary text-primary" : ""}`} />
        </Button>
      </div>

      {/* Stats Row */}
      <div className="flex items-center justify-between text-sm mt-3">
        {/* Client Rating */}
        {clientRating ? (
          <div className="flex items-center gap-1">
            <Star className="h-4 w-4 text-warning fill-warning" />
            <span className="font-medium text-foreground">{clientRating.toFixed(1)}</span>
            {clientReviewCount !== undefined && (
              <span className="text-muted-foreground">
                ({clientReviewCount} {clientReviewCount === 1 ? "review" : "reviews"})
              </span>
            )}
          </div>
        ) : (
          <div />
        )}

        {/* Budget Display with Bid Count */}
        {budget && (
          <div className="text-right">
            {showBudgetComparison ? (
              <div className="flex flex-col items-end gap-0.5">
                <span className="text-xs text-muted-foreground line-through">{originalBudget}</span>
                <span className="text-xl font-bold text-success">R{acceptedBidAmount?.toLocaleString()}</span>
                <div className="flex items-center justify-between w-full">
                  <span className="font-medium text-primary text-sm">
                    {totalBidCount} {totalBidCount === 1 ? "bid" : "bids"}
                  </span>
                  <span className="text-[10px] text-muted-foreground font-medium">Agreed</span>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-end gap-0.5">
                <span className="text-xl font-bold text-foreground">{budget}</span>
                <span className="font-medium text-primary text-sm">
                  {totalBidCount} {totalBidCount === 1 ? "bid" : "bids"}
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>;
};