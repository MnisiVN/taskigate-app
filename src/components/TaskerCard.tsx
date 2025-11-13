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
    <div className="bg-card rounded-2xl shadow-card border border-border p-3 transition-smooth hover:shadow-elevated active:scale-[0.98]">
      <div className="flex gap-3">
        <Avatar className="w-14 h-14 rounded-xl flex-shrink-0">
          <AvatarImage src={avatar} alt={name} />
          <AvatarFallback className="bg-gradient-primary text-white rounded-xl text-sm">
            {name.charAt(0)}
          </AvatarFallback>
        </Avatar>

        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h3 className="font-semibold text-sm text-foreground truncate">{name}</h3>
            {verified && (
              <Badge variant="success" className="rounded-full text-[10px] px-1.5 py-0.5 flex-shrink-0">
                Verified
              </Badge>
            )}
          </div>

          <p className="text-xs text-muted-foreground line-clamp-1">
            {skills.join(" • ")}
          </p>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              <span className="text-muted-foreground">
                <span className="font-medium text-foreground">{rating}★</span>
                <span> ({reviewCount})</span>
              </span>
            </div>
            <span className="text-sm font-bold text-primary">{rate}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
