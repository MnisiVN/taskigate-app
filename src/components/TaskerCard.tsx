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
    <div className="bg-card rounded-2xl shadow-sm border border-border/50 p-4 transition-all duration-200 hover:shadow-md active:scale-[0.98] w-full">
      <div className="flex flex-col items-center text-center gap-3">
        {/* Avatar Section */}
        <div className="relative">
          <Avatar className="w-20 h-20">
            <AvatarImage src={avatar} alt={name} className="object-cover" />
            <AvatarFallback className="bg-muted text-foreground text-xl font-semibold">
              {name.charAt(0)}
            </AvatarFallback>
          </Avatar>
          {verified && (
            <div className="absolute -bottom-1 -right-1 bg-background rounded-full p-0.5 shadow-sm">
              <CheckCircle2 className="w-5 h-5 text-primary fill-primary/20" />
            </div>
          )}
        </div>

        {/* Name and Skills */}
        <div className="w-full">
          <h3 className="font-semibold text-sm text-foreground mb-1">
            {name}
          </h3>
          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
            {skills.join(" • ")}
          </p>
        </div>

        {/* Stats Section */}
        <div className="w-full pt-3 border-t border-border/50 space-y-2">
          {/* Rating and Distance */}
          <div className="flex items-center justify-center gap-3 text-xs">
            <div className="flex items-center gap-1">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              <span className="font-semibold text-foreground">{rating}</span>
              <span className="text-muted-foreground">({reviewCount})</span>
            </div>
            {distance && (
              <>
                <span className="text-muted-foreground">•</span>
                <div className="flex items-center gap-1 text-muted-foreground">
                  <MapPin className="w-3 h-3" />
                  <span>{distance}</span>
                </div>
              </>
            )}
          </div>

          {/* Rate */}
          <div>
            <div className="text-lg font-bold text-foreground">{rate}</div>
            <div className="text-xs text-muted-foreground">per hour</div>
          </div>
        </div>
      </div>
    </div>
  );
};
