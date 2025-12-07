import { Clock, MapPin, AlertCircle, Shield } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface TaskPricingSectionProps {
  budget: string;
  isUrgent?: boolean;
  isRemote?: boolean;
  location?: string;
  timeAgo: string;
  status: string;
  escrowStatus?: string;
}

export const TaskPricingSection = ({
  budget,
  isUrgent,
  isRemote,
  location,
  timeAgo,
  status,
  escrowStatus,
}: TaskPricingSectionProps) => {
  const getStatusBadge = () => {
    switch (status) {
      case "open":
        return (
          <Badge className="bg-success/10 text-success border-success/20">
            Open for Bids
          </Badge>
        );
      case "assigned":
        return escrowStatus === "pending_deposit" ? (
          <Badge className="bg-warning/10 text-warning border-warning/20">
            Awaiting Payment
          </Badge>
        ) : (
          <Badge className="bg-primary/10 text-primary border-primary/20">
            Assigned
          </Badge>
        );
      case "funded":
        return (
          <Badge className="bg-success/10 text-success border-success/20">
            <Shield className="h-3 w-3 mr-1" />
            Ready to Start
          </Badge>
        );
      case "in_progress":
        return (
          <Badge className="bg-primary/10 text-primary border-primary/20">
            In Progress
          </Badge>
        );
      case "awaiting_review":
      case "completion_requested":
        return (
          <Badge className="bg-warning/10 text-warning border-warning/20">
            Awaiting Review
          </Badge>
        );
      case "completed":
        return (
          <Badge className="bg-muted text-muted-foreground">
            Completed
          </Badge>
        );
      default:
        return null;
    }
  };

  return (
    <div className="bg-card px-4 py-4 space-y-3">
      {/* Top Row - Urgency & Status */}
      <div className="flex items-center gap-2 flex-wrap">
        {isUrgent && (
          <Badge className="bg-destructive text-destructive-foreground px-3 py-1">
            <AlertCircle className="h-3 w-3 mr-1" />
            URGENT
          </Badge>
        )}
        {getStatusBadge()}
      </div>

      {/* Price Display */}
      <div className="flex items-baseline gap-2">
        <span className="text-2xl font-bold text-foreground">{budget}</span>
        <span className="text-sm text-muted-foreground">Budget</span>
      </div>

      {/* Location & Time */}
      <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
        <div className="flex items-center gap-1">
          <MapPin className="h-4 w-4" />
          <span>{isRemote ? "Remote" : location || "Not specified"}</span>
        </div>
        <div className="flex items-center gap-1">
          <Clock className="h-4 w-4" />
          <span>Posted {timeAgo}</span>
        </div>
      </div>

      {/* Escrow Trust Indicator */}
      {status !== "open" && status !== "completed" && (
        <div className="flex items-center gap-2 p-3 bg-success/5 border border-success/20 rounded-lg">
          <Shield className="h-5 w-5 text-success" />
          <div>
            <p className="text-sm font-medium text-foreground">Secure Escrow Payment</p>
            <p className="text-xs text-muted-foreground">Funds protected until job is complete</p>
          </div>
        </div>
      )}
    </div>
  );
};
