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
        "bg-card rounded-xl shadow-card border border-border overflow-hidden transition-smooth hover:shadow-elevated active:scale-[0.98] cursor-pointer",
        className
      )}
    >
      <div className="flex gap-3 p-2.5">
        {/* Content */}
        <div className="flex-1 min-w-0 space-y-1.5">
          {/* Title & Urgency */}
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-semibold text-sm text-foreground line-clamp-1">
              {title}
            </h3>
            {urgency === "urgent" && (
              <Badge variant="destructive" className="shrink-0 rounded-full text-[9px] px-1.5 py-0">
                Urgent
              </Badge>
            )}
          </div>

          {/* Description */}
          <p className="text-[10px] text-muted-foreground line-clamp-1">
            {description}
          </p>

          {/* Category, Status & Posted Time */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <Badge variant="secondary" className="rounded-full text-[9px] px-2 py-0">
              {category}
            </Badge>
            <Badge variant="outline" className="rounded-full text-[9px] px-2 py-0">
              {status}
            </Badge>
            {postedAt && (
              <div className="flex items-center gap-0.5 text-[9px] text-muted-foreground">
                <Clock className="w-3 h-3" />
                <span>{formatDistanceToNow(postedAt, { addSuffix: true })}</span>
              </div>
            )}
          </div>

          {/* Footer - Rating, Distance & Budget */}
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
              <div className="flex items-center gap-0.5">
                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                <span className="font-medium">{clientRating}</span>
              </div>
              {distance && (
                <div className="flex items-center gap-0.5">
                  <MapPin className="w-3 h-3" />
                  <span>{distance}</span>
                </div>
              )}
            </div>
            <span className="text-[11px] font-bold text-primary flex-shrink-0">
              {budget}
            </span>
          </div>
        </div>

        {/* Image - Right Side Full Height */}
        <div className="w-24 -my-2.5 -mr-2.5 rounded-l-lg overflow-hidden bg-muted flex-shrink-0">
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
      </div>
    </div>
  );
};
