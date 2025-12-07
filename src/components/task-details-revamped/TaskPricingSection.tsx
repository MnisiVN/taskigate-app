import { Clock, MapPin, AlertCircle, Shield } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface TaskPricingSectionProps {
  budget: string;
  isUrgent?: boolean;
  isRemote?: boolean;
  location?: string;
  timeAgo: string;
  bidCount?: number;
}

export const TaskPricingSection = ({
  budget,
  isUrgent,
  isRemote,
  location,
  timeAgo,
  bidCount = 0,
}: TaskPricingSectionProps) => {
  return (
    <div className="space-y-3">
      {/* Bid Count & Budget Row */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">
            {bidCount} {bidCount === 1 ? "bid" : "bids"}
          </span>
          {isUrgent && (
            <Badge className="bg-destructive text-destructive-foreground px-2 py-0.5">
              <AlertCircle className="h-3 w-3 mr-1" />
              URGENT
            </Badge>
          )}
        </div>
        <div className="flex items-baseline gap-1.5">
          <span className="text-xl font-bold text-foreground">{budget}</span>
          <span className="text-xs text-muted-foreground">Budget</span>
        </div>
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
    </div>
  );
};
