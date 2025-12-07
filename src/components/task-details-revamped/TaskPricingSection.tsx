import { Clock, MapPin, AlertCircle, Shield } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface TaskPricingSectionProps {
  budget: string;
  isUrgent?: boolean;
  isRemote?: boolean;
  location?: string;
  timeAgo: string;
}

export const TaskPricingSection = ({
  budget,
  isUrgent,
  isRemote,
  location,
  timeAgo,
}: TaskPricingSectionProps) => {
  return (
    <div className="bg-card px-4 py-4 space-y-3">
      {/* Price Display with Urgency Badge */}
      <div className="flex items-center justify-between">
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-bold text-foreground">{budget}</span>
          <span className="text-sm text-muted-foreground">Budget</span>
        </div>
        {isUrgent && (
          <Badge className="bg-destructive text-destructive-foreground px-3 py-1">
            <AlertCircle className="h-3 w-3 mr-1" />
            URGENT
          </Badge>
        )}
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
