import { CheckCircle2, Clock, TrendingUp, Shield, DollarSign, TrendingDown, Timer } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface AcceptedBidBannerProps {
  bidAmount: number;
  platformFeePercent: number;
  taskerEarnings: number;
  createdAt: string;
  isTasker?: boolean;
  averageBidAmount?: number;
  estimatedHours?: number;
}

export const AcceptedBidBanner = ({
  bidAmount,
  platformFeePercent,
  taskerEarnings,
  createdAt,
  isTasker = false,
  averageBidAmount,
  estimatedHours = 4,
}: AcceptedBidBannerProps) => {
  const platformFee = bidAmount * (platformFeePercent / 100);
  const bidDifference = averageBidAmount ? bidAmount - averageBidAmount : null;
  const isCompetitive = bidDifference !== null && bidDifference < 0;
  const hourlyRate = estimatedHours > 0 ? taskerEarnings / estimatedHours : 0;

  return (
    <section className="px-4 pt-2">
      <Card className={cn(
        "p-4 border-2 bg-gradient-to-br relative overflow-hidden animate-slide-in-bounce",
        isTasker 
          ? "border-success/50 from-success/10 to-success/5" 
          : "border-warning/50 from-warning/10 to-warning/5"
      )}>
        {/* Decorative background pattern */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none">
          <div className="absolute top-4 right-4 w-20 h-20 rounded-full border-4 border-current" />
          <div className="absolute bottom-4 left-4 w-16 h-16 rounded-full border-4 border-current" />
          <CheckCircle2 className="absolute top-8 left-8 h-12 w-12" />
        </div>

        <div className="relative z-10">
          {/* Header */}
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className={cn(
                "p-2 rounded-full",
                isTasker ? "bg-success/20" : "bg-warning/20"
              )}>
                {isTasker ? (
                  <CheckCircle2 className={cn("h-5 w-5", "text-success")} />
                ) : (
                  <Clock className={cn("h-5 w-5", "text-warning")} />
                )}
              </div>
              <div>
                <h3 className="font-bold text-base">
                  {isTasker ? "Bid Accepted! 🎉" : "Awaiting Payment"}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {formatDistanceToNow(new Date(createdAt), { addSuffix: true })}
                </p>
              </div>
            </div>
            
            <Badge variant={isTasker ? "default" : "secondary"} className="text-xs">
              {isTasker ? "Won" : "Pending"}
            </Badge>
          </div>

          {/* Earnings Breakdown for Tasker */}
          {isTasker && (
            <div className="space-y-3 mt-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-background/50 backdrop-blur-sm rounded-lg p-3 border border-border/50">
                  <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
                    <DollarSign className="h-3.5 w-3.5" />
                    <p className="text-xs font-medium">Bid Amount</p>
                  </div>
                  <p className="text-xl font-bold">R{bidAmount.toFixed(2)}</p>
                </div>

                <div className="bg-background/50 backdrop-blur-sm rounded-lg p-3 border border-border/50">
                  <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
                    <TrendingUp className="h-3.5 w-3.5" />
                    <p className="text-xs font-medium">You'll Earn</p>
                  </div>
                  <p className="text-xl font-bold text-success">R{taskerEarnings.toFixed(2)}</p>
                </div>
              </div>

              {/* Bid Comparison & Profitability */}
              <div className="grid grid-cols-2 gap-3">
                {bidDifference !== null && (
                  <div className="bg-background/50 backdrop-blur-sm rounded-lg p-3 border border-border/50">
                    <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
                      {isCompetitive ? (
                        <TrendingDown className="h-3.5 w-3.5 text-success" />
                      ) : (
                        <TrendingUp className="h-3.5 w-3.5 text-muted-foreground" />
                      )}
                      <p className="text-xs font-medium">vs Avg Bid</p>
                    </div>
                    <p className={cn(
                      "text-sm font-bold",
                      isCompetitive ? "text-success" : "text-muted-foreground"
                    )}>
                      {isCompetitive ? '-' : '+'}R{Math.abs(bidDifference).toFixed(0)} 
                      {isCompetitive && " 🎯"}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      {isCompetitive ? "Competitive!" : "Above average"}
                    </p>
                  </div>
                )}

                <div className="bg-background/50 backdrop-blur-sm rounded-lg p-3 border border-border/50">
                  <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
                    <Timer className="h-3.5 w-3.5" />
                    <p className="text-xs font-medium">Hourly Rate</p>
                  </div>
                  <p className="text-sm font-bold text-primary">
                    R{hourlyRate.toFixed(0)}/hr
                  </p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    Est. {estimatedHours}h task
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Fee Info */}
          <div className="mt-3 p-2.5 bg-muted/30 rounded-lg border border-border/30">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5">
                <Shield className="h-3 w-3 text-muted-foreground" />
                <span className="text-muted-foreground">Platform Fee ({platformFeePercent}%)</span>
              </div>
              <span className="font-semibold">R{platformFee.toFixed(2)}</span>
            </div>
          </div>

          {/* Status Message */}
          <div className="mt-3 text-center">
            <p className="text-xs text-muted-foreground">
              {isTasker 
                ? "Payment will be held in escrow until task completion" 
                : "Please complete the payment to start the task"}
            </p>
          </div>
        </div>
      </Card>
    </section>
  );
};
