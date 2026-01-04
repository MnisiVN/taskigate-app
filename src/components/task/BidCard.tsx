import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Star, Clock, MessageCircle, BadgeCheck } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { formatName } from "@/lib/utils";

interface BidCardProps {
  bid: {
    id: string;
    amount: number;
    eta_days: number;
    message?: string | null;
    created_at: string;
    status: string;
    tasker_id: string;
    first_name?: string;
    last_name?: string;
    avatar_url?: string;
    rating?: number;
    total_reviews?: number;
    kyc_status?: string;
  };
  onAccept?: (bidId: string) => void;
  onViewProfile?: (taskerId: string) => void;
  showActions?: boolean;
  isOwn?: boolean;
}

export function BidCard({ bid, onAccept, onViewProfile, showActions = true, isOwn = false }: BidCardProps) {
  const taskerName = formatName(bid.first_name, bid.last_name);
  const taskerInitials = `${bid.first_name?.[0] || ''}${bid.last_name?.[0] || ''}`.toUpperCase();

  return (
    <Card className="border-border">
      <CardContent className="p-3">
        <div className="flex items-start gap-3">
          <Avatar className="w-12 h-12 border border-border">
            <AvatarImage src={bid.avatar_url || undefined} />
            <AvatarFallback className="bg-secondary text-secondary-foreground">
              {taskerInitials}
            </AvatarFallback>
          </Avatar>

          <div className="flex-1 space-y-2">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-1.5">
                  <h4 className="text-sm font-semibold text-foreground">{taskerName}</h4>
                  {bid.kyc_status === 'verified' && (
                    <BadgeCheck className="w-4 h-4 text-primary flex-shrink-0" />
                  )}
                </div>
                {bid.rating && (
                  <div className="flex items-center gap-1 mt-0.5">
                    <Star className="w-3 h-3 fill-warning text-warning" />
                    <span className="text-xs text-muted-foreground">
                      {bid.rating.toFixed(1)} ({bid.total_reviews || 0})
                    </span>
                  </div>
                )}
              </div>
              <div className="text-right">
                <div className="text-lg font-bold text-foreground">R{bid.amount}</div>
                {bid.status !== 'pending' && (
                  <Badge variant={bid.status === 'accepted' ? 'success' : 'outline'} className="text-xs mt-1">
                    {bid.status}
                  </Badge>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <div className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                <span>{bid.eta_days} day{bid.eta_days !== 1 ? 's' : ''}</span>
              </div>
              <span>•</span>
              <span>{formatDistanceToNow(new Date(bid.created_at), { addSuffix: true })}</span>
            </div>

            {bid.message && (
              <p className="text-xs text-muted-foreground bg-muted/50 p-2 rounded-lg">
                {bid.message}
              </p>
            )}

            {showActions && !isOwn && bid.status === 'pending' && (
              <div className="flex gap-2 pt-1">
                <Button
                  size="sm"
                  onClick={() => onAccept?.(bid.id)}
                  className="flex-1"
                >
                  Accept Offer
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onViewProfile?.(bid.tasker_id)}
                >
                  <MessageCircle className="w-4 h-4" />
                </Button>
              </div>
            )}

            {isOwn && (
              <div className="pt-1">
                <Badge variant="default" className="text-xs">
                  Your Offer
                </Badge>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
