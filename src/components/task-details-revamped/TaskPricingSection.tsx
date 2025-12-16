import { Clock, MapPin, AlertCircle, Shield } from "lucide-react";
import { Badge } from "@/components/ui/badge";
interface TaskPricingSectionProps {
  isUrgent?: boolean;
  isRemote?: boolean;
  location?: string;
  timeAgo: string;
}
export const TaskPricingSection = ({
  isUrgent,
  isRemote,
  location,
  timeAgo
}: TaskPricingSectionProps) => {
  return <div className="space-y-3">
      {/* Location & Time */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <div className="flex items-center gap-1">
          <Clock className="h-4 w-4" />
          <span>Posted {timeAgo}</span>
        </div>
        
        {/* Urgency Badge - Bottom Right */}
        {isUrgent && <Badge className="bg-destructive text-destructive-foreground px-3 py-1">
            <AlertCircle className="h-3 w-3 mr-1" />
            URGENT
          </Badge>}
      </div>
    </div>;
};