import { Star, ChevronRight, Users, Gavel } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDistanceToNow, differenceInHours } from "date-fns";
import { useMemo } from "react";

interface Bid {
  id: string;
  amount: number;
  created_at: string;
  status: string;
  profiles?: {
    first_name?: string;
    last_name?: string;
    avatar_url?: string;
    rating?: number;
    total_reviews?: number;
  };
}

interface TaskBidsPreviewProps {
  bids: Bid[];
  totalBidCount: number;
  onBidClick?: (bidId: string) => void;
  onViewAllClick?: () => void;
}

// Calculate bid score based on multiple factors
const calculateBidScore = (bid: Bid, allBids: Bid[]): number => {
  let score = 0;
  
  // Rating score (max 40 points) - Higher rating = higher score
  const rating = bid.profiles?.rating || 0;
  score += (rating / 5) * 40;
  
  // Reviews score (max 25 points) - More reviews = more trustworthy
  const reviews = bid.profiles?.total_reviews || 0;
  const maxReviews = Math.max(...allBids.map(b => b.profiles?.total_reviews || 0), 1);
  score += (Math.min(reviews, maxReviews) / maxReviews) * 25;
  
  // Price competitiveness (max 20 points) - Lower price = higher score
  const prices = allBids.map(b => b.amount);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const priceRange = maxPrice - minPrice || 1;
  score += ((maxPrice - bid.amount) / priceRange) * 20;
  
  // Recency score (max 15 points) - Faster response = higher score
  const hoursAgo = differenceInHours(new Date(), new Date(bid.created_at));
  const recencyScore = Math.max(0, 15 - (hoursAgo * 0.5)); // Lose 0.5 points per hour
  score += recencyScore;
  
  return score;
};

export const TaskBidsPreview = ({
  bids,
  totalBidCount,
  onBidClick,
  onViewAllClick,
}: TaskBidsPreviewProps) => {
  // Sort bids by calculated score (highest first)
  const rankedBids = useMemo(() => {
    if (bids.length === 0) return [];
    
    return [...bids]
      .map(bid => ({
        ...bid,
        score: calculateBidScore(bid, bids)
      }))
      .sort((a, b) => b.score - a.score);
  }, [bids]);

  if (totalBidCount === 0) {
    return (
      <div className="text-center py-8">
        <Users className="h-12 w-12 mx-auto mb-3 text-muted-foreground/50" />
        <p className="text-sm text-muted-foreground">No bids yet</p>
        <p className="text-xs text-muted-foreground mt-1">Be the first to submit a bid!</p>
      </div>
    );
  }

  const previewBids = rankedBids.slice(0, 3);

  return (
    <div className="space-y-3">
      {previewBids.map((bid, index) => (
        <div
          key={bid.id}
          onClick={() => onBidClick?.(bid.id)}
          className="flex items-center justify-between p-3 bg-muted/50 rounded-xl cursor-pointer hover:bg-muted transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="relative">
              <Avatar className="h-10 w-10">
                <AvatarImage src={bid.profiles?.avatar_url} />
                <AvatarFallback>
                  {bid.profiles?.first_name?.[0]}
                  {bid.profiles?.last_name?.[0]}
                </AvatarFallback>
              </Avatar>
              {index === 0 && (
                <Badge className="absolute -top-1 -right-1 h-4 px-1.5 text-[10px] bg-success text-white border-0 rounded-full">
                  #1
                </Badge>
              )}
            </div>
            <div>
              <p className="font-medium text-sm text-foreground">
                {bid.profiles?.first_name} {bid.profiles?.last_name}
              </p>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Star className="h-3 w-3 text-warning fill-warning" />
                <span>
                  {bid.profiles?.rating ? Number(bid.profiles.rating).toFixed(1) : "New"} • {bid.profiles?.total_reviews || 0} reviews
                </span>
              </div>
            </div>
          </div>
          <div className="text-right flex items-center gap-2">
            <div>
              <p className="font-bold text-foreground">R{bid.amount}</p>
              <p className="text-xs text-muted-foreground">
                {formatDistanceToNow(new Date(bid.created_at), { addSuffix: true })}
              </p>
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </div>
        </div>
      ))}

      {totalBidCount > 3 && (
        <Button
          variant="ghost"
          className="w-full text-primary"
          onClick={onViewAllClick}
        >
          <Gavel className="h-4 w-4 mr-2" />
          View all {totalBidCount} bids
        </Button>
      )}
    </div>
  );
};
