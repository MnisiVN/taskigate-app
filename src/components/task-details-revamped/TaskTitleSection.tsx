import { Share2, Tag, Star, Gavel } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

interface TaskTitleSectionProps {
  title: string;
  category?: string;
  subcategory?: string;
  totalBidCount?: number;
  clientRating?: number;
  clientReviewCount?: number;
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
  onShare,
  onCategoryClick,
}: TaskTitleSectionProps) => {
  return (
    <div className="bg-card px-4 py-4">
      {/* Title Row */}
      <div className="flex items-start justify-between gap-3">
        <h1 className="text-xl font-bold text-foreground leading-tight flex-1">
          {title}
        </h1>
        <Button
          variant="ghost"
          size="icon"
          className="shrink-0 h-10 w-10 text-muted-foreground hover:text-foreground"
          onClick={onShare}
        >
          <Share2 className="h-5 w-5" />
        </Button>
      </div>

      {/* Category Link */}
      {(category || subcategory) && (
        <button
          onClick={onCategoryClick}
          className="mt-1 text-sm font-medium text-primary hover:underline flex items-center gap-1"
        >
          <Tag className="h-3 w-3" />
          {subcategory || category}
        </button>
      )}

      <Separator className="my-3" />

      {/* Stats Row */}
      <div className="flex items-center gap-4 text-sm">
        {/* Bid Count */}
        <div className="flex items-center gap-1.5 text-muted-foreground">
          <Gavel className="h-4 w-4" />
          <span className="font-medium text-primary">
            {totalBidCount} {totalBidCount === 1 ? "bid" : "bids"}
          </span>
        </div>

        {/* Client Rating */}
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
      </div>
    </div>
  );
};
