import { Star, MapPin, Calendar } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { formatFullName } from "@/lib/utils";
import { format } from "date-fns";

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
  memberSince
}: TaskClientCardProps) => {
  const formattedName = formatFullName(name);
  const initials = name.split(" ").map(n => n.charAt(0)).join("").slice(0, 2).toUpperCase();
  
  const formatMemberSince = (dateStr?: string) => {
    if (!dateStr) return null;
    try {
      return format(new Date(dateStr), "MMMM yyyy");
    } catch {
      return null;
    }
  };
  
  const memberSinceFormatted = formatMemberSince(memberSince);
  
  return (
    <div className="bg-gradient-to-r from-success/5 to-success/10 rounded-xl p-3 md:p-4 border border-success/20">
      <div className="flex items-center justify-between">
        <div className="flex-1 min-w-0 mr-3">
          <p className="text-base md:text-xl font-medium text-foreground">
            {formattedName}
          </p>

          {/* Location */}
          {location && (
            <div className="flex items-center gap-1 text-xs md:text-sm text-muted-foreground mt-0.5">
              <MapPin className="h-3 w-3 md:h-4 md:w-4" />
              <span>{location}</span>
            </div>
          )}
          
          {/* Member Since */}
          {memberSinceFormatted && (
            <div className="flex items-center gap-1 text-xs md:text-sm text-muted-foreground mt-0.5">
              <Calendar className="h-3 w-3 md:h-4 md:w-4" />
              <span>Member since {memberSinceFormatted}</span>
            </div>
          )}
        </div>
        <Avatar className="w-12 h-12 md:w-14 md:h-14 flex-shrink-0">
          <AvatarImage src={avatarUrl || ''} alt={formattedName} />
          <AvatarFallback className="bg-primary/10 text-primary font-semibold">
            {initials}
          </AvatarFallback>
        </Avatar>
      </div>
    </div>
  );
};