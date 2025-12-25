import { Star, ChevronRight, Gavel, UserPlus, Sparkles, Shield, Clock } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDistanceToNow, differenceInHours } from "date-fns";
import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { formatName } from "@/lib/utils";
import { useLiveRatings } from "@/hooks/useLiveRatings";

interface Bid {
  id: string;
  amount: number;
  created_at: string;
  status: string;
  eta_days?: number;
  message?: string | null;
  profiles?: {
    first_name?: string;
    last_name?: string;
    avatar_url?: string;
    rating?: number;
    total_reviews?: number;
    kyc_status?: string;
  };
}

interface TaskBidsPreviewProps {
  bids: Bid[];
  totalBidCount: number;
  onBidClick?: (bidId: string) => void;
  onViewAllClick?: () => void;
  isTaskOwner?: boolean;
  isTasker?: boolean;
  taskId?: string;
  isLoading?: boolean;
}

// Calculate bid score based on multiple factors
const calculateBidScore = (bid: Bid, allBids: Bid[], liveRatings: { [userId: string]: { rating: number; totalReviews: number } }): number => {
  let score = 0;
  
  // Get live rating for this tasker
  const taskerId = (bid as any).tasker_id;
  const liveRating = taskerId ? liveRatings[taskerId] : undefined;
  const rating = liveRating?.rating || bid.profiles?.rating || 0;
  const reviews = liveRating?.totalReviews || bid.profiles?.total_reviews || 0;
  
  // Rating score (max 40 points) - Higher rating = higher score
  score += (rating / 5) * 40;
  
  // Reviews score (max 25 points) - More reviews = more trustworthy
  const maxReviews = Math.max(...allBids.map(b => {
    const bTaskerId = (b as any).tasker_id;
    const bLiveRating = bTaskerId ? liveRatings[bTaskerId] : undefined;
    return bLiveRating?.totalReviews || b.profiles?.total_reviews || 0;
  }), 1);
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
  isTaskOwner = false,
  isTasker = false,
  taskId,
  isLoading = false,
}: TaskBidsPreviewProps) => {
  const navigate = useNavigate();
  
  // Get all tasker IDs from bids
  const taskerIds = useMemo(() => {
    return bids.map(bid => (bid as any).tasker_id).filter(Boolean);
  }, [bids]);
  
  // Fetch live ratings for all taskers in the bids
  const { data: liveRatings = {} } = useLiveRatings(taskerIds);
  
  // Sort bids by calculated score (highest first) - MUST be before any early returns
  const rankedBids = useMemo(() => {
    if (bids.length === 0) return [];
    
    return [...bids]
      .map(bid => ({
        ...bid,
        score: calculateBidScore(bid, bids, liveRatings)
      }))
      .sort((a, b) => b.score - a.score);
  }, [bids, liveRatings]);
  
  // Loading skeleton
  if (isLoading && bids.length === 0) {
    return (
      <div className="space-y-3">
        {[1, 2].map((i) => (
          <div key={i} className="flex items-center justify-between p-3 bg-muted/50 rounded-xl">
            <div className="flex items-center gap-3">
              <Skeleton className="h-10 w-10 rounded-full" />
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-3 w-32" />
              </div>
            </div>
            <div className="text-right space-y-1.5">
              <Skeleton className="h-4 w-16 ml-auto" />
              <Skeleton className="h-3 w-20 ml-auto" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  // Empty state - personalized based on user role
  if (totalBidCount === 0) {
    // Task owner - encourage them to invite taskers
    if (isTaskOwner) {
      return (
        <div className="text-center py-8">
          <div className="h-12 w-12 mx-auto mb-3 rounded-full bg-primary/10 flex items-center justify-center">
            <Gavel className="h-6 w-6 text-primary" />
          </div>
          <p className="text-sm font-medium text-foreground">No bids yet</p>
          <p className="text-xs text-muted-foreground mt-1 mb-4">
            Invite trusted taskers to get quotes faster
          </p>
          <Button 
            variant="outline" 
            size="sm"
            className="rounded-full"
            onClick={() => navigate('/browse-taskers')}
          >
            <UserPlus className="h-4 w-4 mr-2" />
            Browse Taskers
          </Button>
        </div>
      );
    }
    
    // Tasker - encourage them to be first to bid
    if (isTasker) {
      return (
        <div className="text-center py-8">
          <div className="h-12 w-12 mx-auto mb-3 rounded-full bg-success/10 flex items-center justify-center">
            <Sparkles className="h-6 w-6 text-success" />
          </div>
          <p className="text-sm font-medium text-foreground">Be the first!</p>
          <p className="text-xs text-muted-foreground mt-1">
            No bids yet — submit yours to stand out
          </p>
        </div>
      );
    }
    
    // Other clients - don't show bids section or show minimal info
    return null;
  }

  const previewBids = rankedBids.slice(0, 3);

  return (
    <div className="space-y-3">
      {previewBids.map((bid, index) => (
        <div
          key={bid.id}
          onClick={() => onBidClick?.(bid.id)}
          className="p-4 bg-muted/50 rounded-xl cursor-pointer hover:bg-muted transition-colors"
        >
          {/* Top row: Avatar, Name, Amount */}
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center gap-3">
              <div className="relative">
                <Avatar className="h-12 w-12">
                  <AvatarImage src={bid.profiles?.avatar_url} />
                  <AvatarFallback className="text-sm">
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
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-sm text-foreground">
                    {formatName(bid.profiles?.first_name, bid.profiles?.last_name)}
                  </p>
                  {bid.profiles?.kyc_status === 'verified' && (
                    <Badge variant="secondary" className="gap-0.5 text-[9px] px-1.5 py-0 h-4 bg-green-500/10 text-green-600 border-green-500/30">
                      <Shield className="h-2.5 w-2.5" />
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Star className="h-3 w-3 text-warning fill-warning" />
                  <span>
                    {(() => {
                      const taskerId = (bid as any).tasker_id;
                      const live = taskerId ? liveRatings[taskerId] : undefined;
                      const rating = live?.rating || bid.profiles?.rating || 0;
                      const reviews = live?.totalReviews || bid.profiles?.total_reviews || 0;
                      return rating > 0 
                        ? `${rating.toFixed(1)} (${reviews})` 
                        : "New tasker";
                    })()}
                  </span>
                </div>
              </div>
            </div>
            <div className="text-right">
              <p className="font-bold text-lg text-foreground">R{bid.amount}</p>
              <p className="text-[11px] text-muted-foreground">
                {formatDistanceToNow(new Date(bid.created_at), { addSuffix: true })}
              </p>
            </div>
          </div>

          {/* Bottom row: ETA and message preview */}
          <div className="flex items-center justify-between pt-2 border-t border-border/50">
            <div className="flex items-center gap-3">
              {bid.eta_days && (
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  <span>{bid.eta_days} {bid.eta_days === 1 ? 'day' : 'days'}</span>
                </div>
              )}
              {bid.message && (
                <p className="text-xs text-muted-foreground truncate max-w-[180px]">
                  "{bid.message}"
                </p>
              )}
              {!bid.eta_days && !bid.message && (
                <p className="text-xs text-muted-foreground">Tap to view details</p>
              )}
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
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
