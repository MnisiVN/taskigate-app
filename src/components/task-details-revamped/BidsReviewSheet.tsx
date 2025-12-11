import { useState, useMemo } from "react";
import { Star, Clock, CheckCircle, TrendingUp, Award, Zap, ChevronRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { formatDistanceToNow, differenceInHours } from "date-fns";
import { cn } from "@/lib/utils";
import { formatName } from "@/lib/utils";

interface Bid {
  id: string;
  amount: number;
  eta_days?: number;
  message?: string | null;
  created_at: string;
  status: string;
  tasker_id: string;
  profiles?: {
    first_name?: string;
    last_name?: string;
    avatar_url?: string;
    rating?: number;
    total_reviews?: number;
    kyc_status?: string;
  };
}

interface BidsReviewSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bids: Bid[];
  totalBidCount: number;
  isMobile: boolean;
  processingBid: boolean;
  onAccept: (bidId: string) => void;
  onReject: (bidId: string) => void;
  onViewBid: (bidId: string) => void;
}

// Calculate bid score based on multiple factors
const calculateBidScore = (bid: Bid, allBids: Bid[]): { score: number; badges: string[] } => {
  let score = 0;
  const badges: string[] = [];
  
  // Rating score (max 40 points)
  const rating = bid.profiles?.rating || 0;
  score += (rating / 5) * 40;
  if (rating >= 4.8) badges.push("top-rated");
  
  // Reviews score (max 25 points)
  const reviews = bid.profiles?.total_reviews || 0;
  const maxReviews = Math.max(...allBids.map(b => b.profiles?.total_reviews || 0), 1);
  score += (Math.min(reviews, maxReviews) / maxReviews) * 25;
  if (reviews >= 50) badges.push("experienced");
  
  // Price competitiveness (max 20 points)
  const prices = allBids.map(b => b.amount);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const priceRange = maxPrice - minPrice || 1;
  const priceScore = ((maxPrice - bid.amount) / priceRange) * 20;
  score += priceScore;
  if (bid.amount === minPrice && allBids.length > 1) badges.push("best-price");
  
  // Recency score (max 15 points)
  const hoursAgo = differenceInHours(new Date(), new Date(bid.created_at));
  const recencyScore = Math.max(0, 15 - (hoursAgo * 0.5));
  score += recencyScore;
  if (hoursAgo < 1) badges.push("fast-response");
  
  // Verified bonus
  if (bid.profiles?.kyc_status === "verified") badges.push("verified");
  
  return { score, badges };
};

const getBadgeInfo = (badge: string) => {
  switch (badge) {
    case "top-rated":
      return { label: "Top Rated", icon: Star, className: "bg-warning/10 text-warning border-warning/20" };
    case "experienced":
      return { label: "Experienced", icon: Award, className: "bg-primary/10 text-primary border-primary/20" };
    case "best-price":
      return { label: "Best Price", icon: TrendingUp, className: "bg-success/10 text-success border-success/20" };
    case "fast-response":
      return { label: "Quick Reply", icon: Zap, className: "bg-violet-500/10 text-violet-600 border-violet-500/20" };
    case "verified":
      return { label: "Verified", icon: CheckCircle, className: "bg-primary/10 text-primary border-primary/20" };
    default:
      return null;
  }
};

export const BidsReviewSheet = ({
  open,
  onOpenChange,
  bids,
  totalBidCount,
  isMobile,
  processingBid,
  onAccept,
  onReject,
  onViewBid,
}: BidsReviewSheetProps) => {
  // Calculate scores and sort bids
  const rankedBids = useMemo(() => {
    if (!bids || bids.length === 0) return [];
    
    return [...bids]
      .map(bid => ({
        ...bid,
        ...calculateBidScore(bid, bids)
      }))
      .sort((a, b) => b.score - a.score);
  }, [bids]);

  // Calculate quick stats
  const stats = useMemo(() => {
    if (!bids || bids.length === 0) return { avgPrice: 0, minPrice: 0, maxPrice: 0 };
    const prices = bids.map(b => b.amount);
    return {
      avgPrice: Math.round(prices.reduce((a, b) => a + b, 0) / prices.length),
      minPrice: Math.min(...prices),
      maxPrice: Math.max(...prices),
    };
  }, [bids]);

  const BidsContent = () => (
    <div className="flex flex-col h-full">
      {/* Quick Stats Bar */}
      <div className="px-4 pb-3 border-b border-border">
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-4">
            <div className="text-center">
              <p className="text-muted-foreground">Lowest</p>
              <p className="font-semibold text-success">R{stats.minPrice}</p>
            </div>
            <div className="text-center">
              <p className="text-muted-foreground">Average</p>
              <p className="font-semibold">R{stats.avgPrice}</p>
            </div>
            <div className="text-center">
              <p className="text-muted-foreground">Highest</p>
              <p className="font-semibold text-muted-foreground">R{stats.maxPrice}</p>
            </div>
          </div>
          <Badge variant="secondary" className="text-[10px] rounded-full">
            {totalBidCount} bid{totalBidCount !== 1 ? 's' : ''}
          </Badge>
        </div>
      </div>

      {/* Bids List */}
      <ScrollArea className="flex-1 px-4">
        <div className="space-y-3 py-4">
          {rankedBids.map((bid, index) => {
            const taskerName = formatName(bid.profiles?.first_name, bid.profiles?.last_name);
            const isTopPick = index === 0 && bid.status === "pending";
            
            return (
              <div
                key={bid.id}
                className={cn(
                  "relative rounded-xl border transition-all",
                  isTopPick 
                    ? "bg-success/5 border-success/30 shadow-sm" 
                    : "bg-card border-border hover:border-muted-foreground/30"
                )}
              >
                {/* Top Pick Badge - positioned like task card badges */}
                {isTopPick && (
                  <Badge className="absolute -top-2 right-3 bg-success text-white border-0 text-[9px] px-2 py-0.5 h-5 rounded-full shadow-sm z-10">
                    <Award className="h-2.5 w-2.5 mr-1" />
                    Recommended
                  </Badge>
                )}

                {/* Main Content */}
                <div 
                  className="p-4 cursor-pointer"
                  onClick={() => onViewBid(bid.id)}
                >
                  <div className="flex items-start gap-3">
                    {/* Avatar */}
                    <div className="relative">
                      <Avatar className="h-11 w-11 border-2 border-background shadow-sm">
                        <AvatarImage src={bid.profiles?.avatar_url || ""} />
                        <AvatarFallback className="text-sm">
                          {bid.profiles?.first_name?.[0]}{bid.profiles?.last_name?.[0]}
                        </AvatarFallback>
                      </Avatar>
                      {bid.profiles?.kyc_status === "verified" && (
                        <div className="absolute -bottom-0.5 -right-0.5 bg-primary rounded-full p-0.5">
                          <CheckCircle className="h-3 w-3 text-white" />
                        </div>
                      )}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-sm text-foreground truncate">
                            {taskerName}
                          </p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Star className="h-3 w-3 text-warning fill-warning" />
                              <span className="font-medium">
                                {bid.profiles?.rating ? Number(bid.profiles.rating).toFixed(1) : "New"}
                              </span>
                              <span className="text-muted-foreground/60">
                                ({bid.profiles?.total_reviews || 0})
                              </span>
                            </div>
                            {bid.eta_days && (
                              <>
                                <span className="text-muted-foreground/40">•</span>
                                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                  <Clock className="h-3 w-3" />
                                  <span>{bid.eta_days}d</span>
                                </div>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className={cn(
                            "text-lg font-bold",
                            isTopPick ? "text-success" : "text-foreground"
                          )}>
                            R{bid.amount}
                          </p>
                          <p className="text-[10px] text-muted-foreground">
                            {formatDistanceToNow(new Date(bid.created_at), { addSuffix: true })}
                          </p>
                        </div>
                      </div>

                      {/* Badges */}
                      {bid.badges.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {bid.badges.slice(0, 3).map(badge => {
                            const info = getBadgeInfo(badge);
                            if (!info) return null;
                            const Icon = info.icon;
                            return (
                              <Badge 
                                key={badge} 
                                variant="outline" 
                                className={cn("text-[9px] px-1.5 py-0 h-5 rounded-full", info.className)}
                              >
                                <Icon className="h-2.5 w-2.5 mr-0.5" />
                                {info.label}
                              </Badge>
                            );
                          })}
                        </div>
                      )}

                      {/* Message Preview */}
                      {bid.message && (
                        <p className="text-xs text-muted-foreground mt-2 line-clamp-2 italic">
                          "{bid.message}"
                        </p>
                      )}
                    </div>

                    <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0 mt-1" />
                  </div>
                </div>

                {/* Action Buttons */}
                {bid.status === "pending" && (
                  <div className="px-4 pb-4 flex gap-2">
                    <Button
                      size="sm"
                      className="flex-1 h-9"
                      onClick={(e) => {
                        e.stopPropagation();
                        onAccept(bid.id);
                      }}
                      disabled={processingBid}
                    >
                      Accept
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-9 px-4"
                      onClick={(e) => {
                        e.stopPropagation();
                        onReject(bid.id);
                      }}
                      disabled={processingBid}
                    >
                      Decline
                    </Button>
                  </div>
                )}

                {bid.status === "accepted" && (
                  <div className="px-4 pb-4">
                    <Badge className="bg-success/10 text-success border-success/20">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      Accepted
                    </Badge>
                  </div>
                )}

                {bid.status === "rejected" && (
                  <div className="px-4 pb-4">
                    <Badge variant="secondary">Declined</Badge>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent className="max-h-[92vh]">
          <DrawerHeader className="pb-2">
            <div className="flex items-center justify-between">
              <DrawerTitle className="text-lg">Review Bids</DrawerTitle>
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-8 w-8" 
                onClick={() => onOpenChange(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </DrawerHeader>
          <BidsContent />
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] p-0 overflow-hidden">
        <DialogHeader className="p-4 pb-2">
          <DialogTitle>Review Bids</DialogTitle>
        </DialogHeader>
        <BidsContent />
      </DialogContent>
    </Dialog>
  );
};
