import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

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
    <div className="bg-card rounded-2xl shadow-card border border-border p-3">
      <div className="grid grid-cols-[60px_1fr] gap-3">
        <Avatar className="w-[60px] h-[60px] rounded-xl">
          <AvatarImage src={avatar} alt={name} />
          <AvatarFallback className="bg-gradient-primary text-white rounded-xl text-sm">
            {name.charAt(0)}
          </AvatarFallback>
        </Avatar>

        <div className="grid gap-1.5 content-start">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h3 className="font-semibold text-sm text-foreground">{name}</h3>
            {verified && (
              <Badge variant="success" className="rounded-full text-[10px] px-1.5 py-0.5">
                Verified
              </Badge>
            )}
          </div>

          <p className="text-xs text-muted-foreground">
            {skills.join(" • ")}
          </p>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="text-xs text-muted-foreground">
              <span className="font-medium">{rating}★</span>
              <span> ({reviewCount})</span>
            </div>
            <span className="text-xs font-semibold text-foreground">{rate}</span>
          </div>

          <Button 
            className="w-full rounded-full bg-primary text-primary-foreground hover:bg-primary/90 font-medium text-xs h-7" 
            size="sm"
          >
            Invite to Task
          </Button>
        </div>
      </div>
    </div>
  );
};
