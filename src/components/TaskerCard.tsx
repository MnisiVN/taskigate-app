import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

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
    <div className="bg-card rounded-xl shadow-card border border-border p-2.5 transition-smooth hover:shadow-elevated active:scale-[0.98] w-full">
      <div className="flex flex-col gap-2.5">
        <div className="flex items-start gap-2">
          <Avatar className="w-12 h-12 rounded-lg flex-shrink-0">
            <AvatarImage src={avatar} alt={name} />
            <AvatarFallback className="bg-gradient-primary text-white rounded-lg text-sm">
              {name.charAt(0)}
            </AvatarFallback>
          </Avatar>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1 flex-wrap mb-1">
              <h3 className="font-semibold text-xs text-foreground truncate">{name}</h3>
              {verified && (
                <Badge variant="success" className="rounded-full text-[8px] px-1 py-0 leading-none">
                  ✓
                </Badge>
              )}
            </div>
            <p className="text-[10px] text-muted-foreground line-clamp-2 leading-tight">
              {skills.join(" • ")}
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="text-[10px] text-muted-foreground">
              <span className="font-medium text-foreground">{rating}★</span>
              <span className="text-[9px]"> ({reviewCount} reviews)</span>
            </div>
          </div>
          
          {distance && (
            <div className="text-[9px] text-muted-foreground">
              📍 {distance} away
            </div>
          )}
          
          <div className="pt-1.5 border-t border-border flex items-center justify-between">
            <span className="text-xs font-bold text-primary">{rate}</span>
            <span className="text-[9px] text-muted-foreground">per hour</span>
          </div>
        </div>
      </div>
    </div>
  );
};
