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
    <div className="bg-card rounded-[28px] shadow-card border border-border p-4">
      <div className="grid grid-cols-[88px_1fr] gap-4">
        <Avatar className="w-[88px] h-[88px] rounded-[28px]">
          <AvatarImage src={avatar} alt={name} />
          <AvatarFallback className="bg-gradient-primary text-white rounded-[28px]">
            {name.charAt(0)}
          </AvatarFallback>
        </Avatar>

        <div className="grid gap-2 content-start">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-semibold text-lg text-foreground">{name}</h3>
            {verified && (
              <Badge variant="success" className="rounded-[24px] text-sm px-2.5 py-1">
                Verified
              </Badge>
            )}
          </div>

          <p className="text-sm text-muted-foreground">
            {skills.join(" • ")}
          </p>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="text-sm text-muted-foreground">
              <span className="font-medium">{rating}★</span>
              <span> ({reviewCount})</span>
            </div>
            <span className="text-sm font-semibold text-foreground">{rate}</span>
          </div>

          <Button 
            className="w-full rounded-[24px] bg-primary text-primary-foreground hover:bg-primary/90 font-medium" 
            size="default"
          >
            Invite to Task
          </Button>
        </div>
      </div>
    </div>
  );
};
