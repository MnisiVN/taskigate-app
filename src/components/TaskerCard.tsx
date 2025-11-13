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
  // Format name: "FirstName S."
  const formatName = (fullName: string) => {
    const parts = fullName.trim().split(' ');
    if (parts.length === 1) return fullName;
    const firstName = parts[0];
    const surnameInitial = parts[parts.length - 1][0];
    return `${firstName} ${surnameInitial}.`;
  };

  return (
    <div className="bg-card rounded-2xl shadow-sm border border-border/50 p-3 transition-all duration-200 hover:shadow-md active:scale-[0.98] w-full">
      <div className="flex flex-col items-center text-center gap-2">
        {/* Avatar Section */}
        <div className="relative">
          <Avatar className="w-14 h-14">
            <AvatarImage src={avatar} alt={name} className="object-cover" />
            <AvatarFallback className="bg-muted text-foreground text-lg font-semibold">
              {name.charAt(0)}
            </AvatarFallback>
          </Avatar>
          {verified && (
            <div className="absolute -bottom-0.5 -right-0.5 bg-background rounded-full p-0.5 shadow-sm">
              <CheckCircle2 className="w-4 h-4 text-primary fill-primary/20" />
            </div>
          )}
        </div>

        {/* Name and Skills */}
        <div className="w-full">
          <h3 className="font-bold text-sm text-foreground mb-0.5">
            {formatName(name)}
          </h3>
          <p className="text-xs text-muted-foreground line-clamp-1">
            {skills.slice(0, 2).join(" • ")}
          </p>
        </div>

        {/* Stats Section */}
        <div className="w-full space-y-1.5">
          {/* Rating and Distance */}
          <div className="flex items-center justify-center gap-2 text-xs">
            <div className="flex items-center gap-1">
              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
              <span className="font-semibold text-foreground">{rating}</span>
              <span className="text-muted-foreground">({reviewCount})</span>
            </div>
            {distance && (
              <>
                <span className="text-muted-foreground">•</span>
                <div className="flex items-center gap-0.5 text-muted-foreground">
                  <MapPin className="w-3 h-3" />
                  <span>{distance}</span>
                </div>
              </>
            )}
          </div>

          {/* Rate */}
          <div>
            <div className="text-base font-semibold text-foreground">{rate}</div>
            <div className="text-[10px] text-muted-foreground">per hour</div>
          </div>
        </div>
      </div>
    </div>
  );
};
