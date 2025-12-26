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
  memberSince,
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
      <h2 className="text-lg font-semibold text-foreground mb-3">Posted by</h2>
      
      <div className="bg-gradient-to-r from-primary/5 to-primary/10 rounded-lg p-3 border border-primary/20">
        <div className="flex items-center gap-3">
          <Avatar className="h-12 w-12">
            <AvatarImage src={avatarUrl} alt={formattedName} />
            <AvatarFallback className="bg-primary/10 text-primary font-semibold">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-foreground">{formattedName}</p>
            
            {/* Rating & Reviews */}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground mt-1">
              {rating != null && rating > 0 ? (
                <div className="flex items-center gap-1">
                  <Star className="h-3 w-3 text-warning fill-warning" />
                  <span className="font-medium text-foreground">{rating.toFixed(1)}</span>
                  {reviewCount !== undefined && (
                    <span>({reviewCount} {reviewCount === 1 ? "review" : "reviews"})</span>
                  )}
                </div>
              ) : (
                <span className="text-muted-foreground">No reviews yet</span>
              )}
              
              {/* Location */}
              {location && (
                <>
                  <span className="hidden sm:inline">•</span>
                  <div className="flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    <span>{location}</span>
                  </div>
                </>
              )}
            </div>

            {/* Member Since */}
            {memberSinceFormatted && (
              <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
                <Calendar className="h-3 w-3" />
                <span>Member since {memberSinceFormatted}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};