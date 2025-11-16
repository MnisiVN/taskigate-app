import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Star, MessageCircle, User, CheckCircle } from "lucide-react";
import { Link } from "react-router-dom";
import type { Tables } from "@/integrations/supabase/types";

type Profile = Tables<'profiles'>;

interface TaskerProfileCardProps {
  tasker: Profile;
  compact?: boolean;
  onMessage?: () => void;
}

export function TaskerProfileCard({ tasker, compact = false, onMessage }: TaskerProfileCardProps) {
  const taskerName = `${tasker.first_name || ''} ${tasker.last_name || ''}`.trim() || 'Tasker';
  const taskerInitials = `${tasker.first_name?.[0] || ''}${tasker.last_name?.[0] || ''}`.toUpperCase() || 'T';

  return (
    <Card>
      <CardContent className={compact ? "p-2.5" : "p-3"}>
        <div className="flex items-center gap-3">
          <Avatar className={compact ? "w-10 h-10" : "w-12 h-12"}>
            <AvatarImage src={tasker.avatar_url || undefined} />
            <AvatarFallback className="bg-secondary text-secondary-foreground">
              {taskerInitials}
            </AvatarFallback>
          </Avatar>

          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h3 className={`font-semibold text-foreground ${compact ? 'text-sm' : 'text-base'}`}>
                {taskerName}
              </h3>
              {tasker.kyc_status === 'verified' && (
                <CheckCircle className="w-4 h-4 text-primary" />
              )}
            </div>
            {tasker.rating !== null && (
              <div className="flex items-center gap-1 mt-0.5">
                <Star className="w-3 h-3 fill-warning text-warning" />
                <span className="text-xs text-muted-foreground">
                  {tasker.rating.toFixed(1)} ({tasker.total_reviews || 0} reviews)
                </span>
              </div>
            )}
            {tasker.location && (
              <p className="text-xs text-muted-foreground mt-0.5">{tasker.location}</p>
            )}
          </div>

          {!compact && (
            <div className="flex flex-col gap-1.5">
              {onMessage && (
                <Button size="sm" variant="outline" onClick={onMessage}>
                  <MessageCircle className="w-4 h-4" />
                </Button>
              )}
              <Link to={`/tasker/${tasker.user_id}`}>
                <Button size="sm" variant="ghost">
                  <User className="w-4 h-4" />
                </Button>
              </Link>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
