import { Star, MapPin } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { formatFullName } from "@/lib/utils";

interface TaskClientCardProps {
  name: string;
  avatarUrl?: string;
  rating?: number;
  reviewCount?: number;
  location?: string;
  memberSince?: string;
}
export const TaskClientCard = ({
  name,
  avatarUrl,
  rating,
  reviewCount,
  location,
  memberSince,
}: TaskClientCardProps) => {
  const formattedName = formatFullName(name);
  const initials = name.split(" ").map(n => n.charAt(0)).join("").slice(0, 2).toUpperCase();
  return <div className="flex items-center gap-3">
      <Avatar className="h-12 w-12">
        <AvatarImage src={avatarUrl} alt={formattedName} />
        <AvatarFallback className="bg-primary/10 text-primary font-semibold">
          {initials}
        </AvatarFallback>
      </Avatar>
      <div>
        <p className="font-semibold text-foreground">{formattedName}</p>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {rating && <div className="flex items-center gap-1">
              <Star className="h-3 w-3 text-warning fill-warning" />
              <span>{rating.toFixed(1)}</span>
              {reviewCount !== undefined && <span>({reviewCount})</span>}
            </div>}
          {location && <>
              <span>•</span>
              <div className="flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                <span>{location}</span>
              </div>
            </>}
        </div>
      </div>
    </div>;
};