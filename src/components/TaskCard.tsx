import { Star, MapPin, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";

interface TaskCardProps {
  title: string;
  description: string;
  budget: string;
  distance?: string;
  category: string;
  urgency?: "urgent" | "normal";
  clientRating?: number;
  className?: string;
  image?: string;
  status?: string;
  postedAt?: Date;
}

const getStatusVariant = (status: string): "default" | "secondary" | "destructive" | "outline" => {
  const statusLower = status.toLowerCase();
  
  if (statusLower.includes('open')) return 'default';
  if (statusLower.includes('progress') || statusLower.includes('assigned') || statusLower.includes('escrow') || statusLower.includes('funded')) return 'secondary';
  if (statusLower.includes('completed') || statusLower.includes('releasable')) return 'outline';
  if (statusLower.includes('cancelled') || statusLower.includes('disputed')) return 'destructive';
  if (statusLower.includes('awaiting') || statusLower.includes('review') || statusLower.includes('requested')) return 'secondary';
  
  return 'outline';
};

export const TaskCard = ({
  title,
  description,
  budget,
  distance,
  category,
  urgency = "normal",
  clientRating = 4.5,
  className,
  image,
  status = "Open",
  postedAt,
}: TaskCardProps) => {
  return (
      <div
        className={cn(
        "bg-card rounded-lg border border-border overflow-hidden transition-smooth hover:shadow-card active:scale-[0.99] cursor-pointer shadow-card",
        className
      )}
    >
      <div className="flex gap-3 p-3">
        {/* Image - Left Side Full Height */}
        <div className="w-24 h-24 rounded-lg overflow-hidden bg-muted flex-shrink-0">
          {image ? (
            <img 
              src={image} 
              alt={title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-primary opacity-20" />
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0 space-y-1">
          {/* Title & Urgency */}
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-semibold text-sm text-foreground line-clamp-1 leading-tight">
              {title}
            </h3>
            {urgency === "urgent" && (
              <Badge variant="destructive" className="shrink-0 rounded-full text-[10px] px-2 py-0.5">
                Urgent
              </Badge>
            )}
          </div>

          {/* Description */}
          <p className="text-xs text-muted-foreground line-clamp-1">
            {description}
          </p>

          {/* Category, Status & Posted Time */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <Badge variant="secondary" className="rounded-full text-[10px] px-2 py-0.5">
              {category}
            </Badge>
            <Badge variant={getStatusVariant(status)} className="rounded-full text-[10px] px-2 py-0.5">
              {status}
            </Badge>
            {postedAt && (
              <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                <Clock className="w-3 h-3" />
                <span>{formatDistanceToNow(postedAt, { addSuffix: true })}</span>
              </div>
            )}
            <div className="flex items-center gap-0.5 text-[10px] text-muted-foreground">
              <Star className="w-3 h-3 fill-warning text-warning" />
              <span className="font-medium">{clientRating}</span>
            </div>
          </div>

          {/* Footer - Distance & Budget */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 text-xs text-muted-foreground min-w-0 flex-1">
              {distance && (
                <div className="flex items-center gap-0.5 min-w-0 overflow-hidden">
                  <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
                  <span className="truncate">{distance}</span>
                </div>
              )}
            </div>
            <span className="text-sm font-bold text-primary flex-shrink-0">
              {budget}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
