import { Star, MapPin, Clock, DollarSign } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface TaskCardProps {
  title: string;
  description: string;
  budget: string;
  distance?: string;
  category: string;
  urgency?: "urgent" | "normal";
  clientRating?: number;
  className?: string;
  onAction?: () => void;
  actionLabel?: string;
}

export const TaskCard = ({
  title,
  description,
  budget,
  distance,
  category,
  urgency = "normal",
  clientRating = 4.5,
  className,
  onAction,
  actionLabel = "View Task",
}: TaskCardProps) => {
  return (
    <div
      className={cn(
        "bg-card rounded-3xl shadow-card border border-border/50 overflow-hidden transition-smooth hover:shadow-elevated hover:scale-[1.02]",
        className
      )}
    >
      <div className="p-4 space-y-3">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1">
            <h3 className="font-semibold text-base text-foreground line-clamp-1">
              {title}
            </h3>
            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
              {description}
            </p>
          </div>
          {urgency === "urgent" && (
            <Badge variant="destructive" className="shrink-0 rounded-full">
              Urgent
            </Badge>
          )}
        </div>

        {/* Category & Rating */}
        <div className="flex items-center gap-3 text-sm">
          <Badge variant="secondary" className="rounded-full">
            {category}
          </Badge>
          <div className="flex items-center gap-1 text-muted-foreground">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            <span className="font-medium">{clientRating}</span>
          </div>
        </div>

        {/* Details */}
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          {distance && (
            <div className="flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" />
              <span>{distance}</span>
            </div>
          )}
          <div className="flex items-center gap-1 text-primary font-semibold">
            <DollarSign className="w-3.5 h-3.5" />
            <span>{budget}</span>
          </div>
        </div>

        {/* Action Button */}
        <Button
          onClick={onAction}
          className="w-full rounded-full gradient-primary text-white font-semibold shadow-md hover:shadow-lg"
        >
          {actionLabel}
        </Button>
      </div>
    </div>
  );
};
