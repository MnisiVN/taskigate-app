import { useMemo } from "react";
import { Star, Clock, CheckCircle, TrendingUp, Award, Zap, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";
import { formatName } from "@/lib/utils";
import { calculateBidScore, getBadgeInfo, type BidBadge } from "@/lib/bidBadges";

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

const getBadgeIcon = (iconName: string) => {
  switch (iconName) {
    case "Star":
      return Star;
    case "Award":
      return Award;
    case "TrendingUp":
      return TrendingUp;
    case "Zap":
      return Zap;
    case "CheckCircle":
      return CheckCircle;
    default:
      return CheckCircle;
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
  onViewBid
}: BidsReviewSheetProps) => {
  // Calculate scores and sort bids
  const rankedBids = useMemo(() => {
    if (!bids || bids.length === 0) return [];
    return [...bids].map(bid => ({
      ...bid,
      ...calculateBidScore(bid, bids)
    })).sort((a, b) => b.score - a.score);
  }, [bids]);

  // Calculate quick stats
  const stats = useMemo(() => {
    if (!bids || bids.length === 0) return {
      avgPrice: 0,
      minPrice: 0,
      maxPrice: 0
    };
    const prices = bids.map(b => b.amount);
    return {
      avgPrice: Math.round(prices.reduce((a, b) => a + b, 0) / prices.length),
      minPrice: Math.min(...prices),
      maxPrice: Math.max(...prices)
    };
  }, [bids]);
  const BidsContent = () => <div className="flex flex-col h-full">
      {/* Quick Stats Bar */}
      <div className="px-4 pt-3 pb-3 border-b border-border">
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
            {totalBidCount} offer{totalBidCount !== 1 ? 's' : ''}
          </Badge>
        </div>
      </div>

      {/* Bids List */}
      <ScrollArea className="flex-1 px-4">
        <div className="space-y-3 py-4">
          {rankedBids.map((bid, index) => {
          const taskerName = formatName(bid.profiles?.first_name, bid.profiles?.last_name);
          const isTopPick = index === 0 && bid.status === "pending";
          return <div key={bid.id} className={cn("relative rounded-xl border transition-all", isTopPick ? "bg-success/5 border-success/30 shadow-sm" : "bg-card border-border hover:border-muted-foreground/30")}>
                {/* Top Pick Badge - positioned like task card badges */}
                {isTopPick && <Badge className="absolute -top-2 right-3 bg-success text-white border-0 text-[9px] px-2 py-0.5 h-5 rounded-full shadow-sm z-10">
                    <Award className="h-2.5 w-2.5 mr-1" />
                    Recommended
                  </Badge>}

                {/* Main Content */}
                <div className="p-4 cursor-pointer" onClick={() => onViewBid(bid.id)}>
                  <div className="flex items-start gap-3">
                    {/* Avatar */}
                    <div className="relative shrink-0">
                      <Avatar className="h-11 w-11 border-2 border-background shadow-sm">
                        <AvatarImage src={bid.profiles?.avatar_url || ""} />
                        <AvatarFallback className="text-sm">
                          {bid.profiles?.first_name?.[0]}{bid.profiles?.last_name?.[0]}
                        </AvatarFallback>
                      </Avatar>
                      {bid.profiles?.kyc_status === "verified" && <div className="absolute -bottom-0.5 -right-0.5 bg-primary rounded-full p-0.5">
                          <CheckCircle className="h-3 w-3 text-white" />
                        </div>}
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
                            {bid.eta_days && <>
                                <span className="text-muted-foreground/40">•</span>
                                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                  <Clock className="h-3 w-3" />
                                  <span>{bid.eta_days}d</span>
                                </div>
                              </>}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className={cn("text-lg font-bold", isTopPick ? "text-success" : "text-foreground")}>
                            R{bid.amount}
                          </p>
                          <p className="text-[10px] text-muted-foreground">
                            {formatDistanceToNow(new Date(bid.created_at), {
                          addSuffix: true
                        })}
                          </p>
                        </div>
                      </div>
                    </div>

                    <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0 mt-1" />
                  </div>

                  {/* Badges - Full width aligned to start */}
                  {bid.badges.length > 0 && <div className="flex flex-wrap gap-1.5 mt-3">
                      {bid.badges.slice(0, 3).map(badge => {
                  const info = getBadgeInfo(badge);
                  if (!info) return null;
                  const Icon = getBadgeIcon(info.iconName);
                  return <Badge key={badge} variant="outline" className={cn("text-[9px] px-1.5 py-0 h-5 rounded-full", info.className)}>
                            <Icon className="h-2.5 w-2.5 mr-0.5" />
                            {info.label}
                          </Badge>;
                })}
                    </div>}

                  {/* Message Preview - Full width aligned to start */}
                  {bid.message && <p className="text-xs text-muted-foreground mt-2 line-clamp-2 italic">
                      "{bid.message}"
                    </p>}
                </div>

                {/* Action Buttons */}
                {bid.status === "pending" && <div className="px-4 pb-4 flex gap-3">
                    <Button variant="outline" className="flex-1 h-11 rounded-full font-semibold border-destructive text-destructive hover:bg-destructive hover:text-white" onClick={e => {
                e.stopPropagation();
                onReject(bid.id);
              }} disabled={processingBid}>
                      Decline
                    </Button>
                    <Button className="flex-1 h-11 rounded-full font-semibold bg-success hover:bg-success/90 text-white" onClick={e => {
                e.stopPropagation();
                onAccept(bid.id);
              }} disabled={processingBid}>
                      Accept
                    </Button>
                  </div>}

                {bid.status === "accepted" && <div className="px-4 pb-4">
                    <Badge className="bg-success/10 text-success border-success/20">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      Accepted
                    </Badge>
                  </div>}

                {bid.status === "rejected" && <div className="px-4 pb-4">
                    <Badge variant="secondary">Declined</Badge>
                  </div>}
              </div>;
        })}
        </div>
      </ScrollArea>
    </div>;
  if (isMobile) {
    return <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent className="max-h-[92vh]">
          
          <DrawerHeader className="pb-2 pt-0">
            <DrawerTitle className="text-lg text-center">Review Offers</DrawerTitle>
          </DrawerHeader>
          <BidsContent />
        </DrawerContent>
      </Drawer>;
  }
  return <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] p-0 overflow-hidden">
        <DialogHeader className="p-4 pb-2">
          <DialogTitle>Review Offers</DialogTitle>
        </DialogHeader>
        <BidsContent />
      </DialogContent>
    </Dialog>;
};