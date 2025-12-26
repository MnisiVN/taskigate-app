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
    <div className="bg-card rounded-lg p-4 shadow-card border border-border">
      <h2 className="text-lg md:text-xl font-semibold text-foreground mb-3">Posted by</h2>
      
      <div className="bg-gradient-to-r from-primary/5 to-primary/10 rounded-lg p-3 md:p-4 border border-primary/20">
        <div className="flex items-center space-x-3">
          <Avatar className="w-12 h-12 md:w-14 md:h-14">
            <AvatarImage src={avatarUrl || ''} alt={formattedName} />
            <AvatarFallback className="bg-primary/10 text-primary font-semibold">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-base md:text-xl font-medium text-foreground">
              {formattedName}
            </p>
            
            {/* Rating & Reviews */}
            <div className="flex items-center text-xs md:text-sm text-muted-foreground">
              {rating != null && rating > 0 ? (
                <>
                  <Star className="h-3 w-3 md:h-4 md:w-4 text-warning mr-1 fill-warning" />
                  <span>
                    {rating.toFixed(1)} ({reviewCount} {reviewCount === 1 ? "review" : "reviews"})
                  </span>
                </>
              ) : (
                <span>No reviews yet</span>
              )}
            </div>
            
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
        </div>
      </div>
    </div>
  );
};