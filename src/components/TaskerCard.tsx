import { Star, CheckCircle, MapPin } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface TaskerCardProps {
  name: string;
  avatar?: string;
  skills: string[];
  rating: number;
  reviewCount: number;
  rate: string;
  distance?: string;
  verified?: boolean;
  className?: string;
  onInvite?: () => void;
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
  className,
  onInvite,
}: TaskerCardProps) => {
  return (
    <div
      className={cn(
        "bg-card rounded-3xl shadow-card border border-border/50 p-4 space-y-3 transition-smooth hover:shadow-elevated",
        className
      )}
    >
      {/* Avatar & Name */}
      <div className="flex items-start gap-3">
        <Avatar className="w-14 h-14 border-2 border-primary/20">
          <AvatarImage src={avatar} alt={name} />
          <AvatarFallback className="bg-gradient-primary text-white font-semibold">
            {name.charAt(0)}
          </AvatarFallback>
        </Avatar>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <h3 className="font-semibold text-base text-foreground truncate">
              {name}
            </h3>
            {verified && (
              <CheckCircle className="w-4 h-4 text-primary shrink-0" />
            )}
          </div>

          {/* Skills */}
          <div className="flex items-center gap-1 mt-1 text-sm text-muted-foreground">
            {skills.slice(0, 2).map((skill, i) => (
              <span key={skill}>
                {skill}
                {i < Math.min(skills.length - 1, 1) && " •"}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Rating & Reviews */}
      <div className="flex items-center gap-4 text-sm">
        <div className="flex items-center gap-1.5">
          <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
          <span className="font-semibold text-foreground">{rating}</span>
          <span className="text-muted-foreground">({reviewCount})</span>
        </div>

        {distance && (
          <div className="flex items-center gap-1 text-muted-foreground">
            <MapPin className="w-3.5 h-3.5" />
            <span>{distance}</span>
          </div>
        )}
      </div>

      {/* Rate & CTA */}
      <div className="flex items-center justify-between gap-2">
        <div className="text-primary font-bold text-lg">{rate}</div>
        <Button
          onClick={onInvite}
          size="sm"
          className="rounded-full px-5 gradient-mint text-accent-foreground font-semibold shadow-sm hover:shadow-md"
        >
          Invite to Task
        </Button>
      </div>
    </div>
  );
};
