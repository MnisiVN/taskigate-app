import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Star, MapPin, CheckCircle2 } from "lucide-react";

interface TaskerCardProps {
  name: string;
  avatar?: string;
  skills: string[];
  rating: number;
  reviewCount: number;
  rate: string;
  distance?: string;
  verified?: boolean;
}

export const TaskerCard = ({
  name,
  avatar,
  skills,
  rating,
  reviewCount,
  rate,
  distance,
  verified = false,
}: TaskerCardProps) => {
  return (
    <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden transition-all duration-200 hover:shadow-md active:scale-[0.98] w-full">
      <div className="flex gap-3 p-3">
        {/* Avatar Section */}
        <div className="relative flex-shrink-0">
          <Avatar className="w-16 h-16 rounded-xl">
            <AvatarImage src={avatar} alt={name} className="object-cover" />
            <AvatarFallback className="bg-muted text-foreground rounded-xl text-lg font-semibold">
              {name.charAt(0)}
            </AvatarFallback>
          </Avatar>
          {verified && (
            <div className="absolute -bottom-1 -right-1 bg-background rounded-full p-0.5">
              <CheckCircle2 className="w-4 h-4 text-primary fill-primary/20" />
            </div>
          )}
        </div>

        {/* Content Section */}
        <div className="flex-1 min-w-0 flex flex-col justify-between">
          {/* Name and Skills */}
          <div>
            <h3 className="font-semibold text-sm text-foreground mb-1 truncate">
              {name}
            </h3>
            <p className="text-xs text-muted-foreground line-clamp-1 mb-2">
              {skills.slice(0, 2).join(" • ")}
            </p>
          </div>

          {/* Stats Row */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              {/* Rating */}
              <div className="flex items-center gap-1">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                <span className="text-xs font-semibold text-foreground">{rating}</span>
                <span className="text-xs text-muted-foreground">({reviewCount})</span>
              </div>

              {/* Distance */}
              {distance && (
                <div className="flex items-center gap-1 text-muted-foreground">
                  <MapPin className="w-3 h-3" />
                  <span className="text-xs">{distance}</span>
                </div>
              )}
            </div>

            {/* Rate */}
            <div className="text-right">
              <div className="text-sm font-bold text-foreground">{rate}</div>
              <div className="text-[10px] text-muted-foreground">per hour</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
