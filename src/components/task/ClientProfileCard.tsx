import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Star, MessageCircle, User } from "lucide-react";
import { Link } from "react-router-dom";
import type { Tables } from "@/integrations/supabase/types";
import { formatName } from "@/lib/utils";

type Profile = Tables<'profiles'>;

interface ClientProfileCardProps {
  client: Profile;
  compact?: boolean;
  onMessage?: () => void;
}

export function ClientProfileCard({ client, compact = false, onMessage }: ClientProfileCardProps) {
  const clientName = formatName(client.first_name, client.last_name);
  const clientInitials = `${client.first_name?.[0] || ''}${client.last_name?.[0] || ''}`.toUpperCase() || 'C';

  return (
    <Card>
      <CardContent className={compact ? "p-2.5" : "p-3"}>
        <div className="flex items-center gap-3">
          <Avatar className={compact ? "w-10 h-10" : "w-12 h-12"}>
            <AvatarImage src={client.avatar_url || undefined} />
            <AvatarFallback className="bg-secondary text-secondary-foreground">
              {clientInitials}
            </AvatarFallback>
          </Avatar>

          <div className="flex-1">
            <h3 className={`font-semibold text-foreground ${compact ? 'text-sm' : 'text-base'}`}>
              {clientName}
            </h3>
            {client.rating !== null && (
              <div className="flex items-center gap-1 mt-0.5">
                <Star className="w-3 h-3 fill-warning text-warning" />
                <span className="text-xs text-muted-foreground">
                  {client.rating.toFixed(1)} ({client.total_reviews || 0} reviews)
                </span>
              </div>
            )}
          </div>

          {!compact && (
            <div className="flex flex-col gap-1.5">
              {onMessage && (
                <Button size="sm" variant="outline" onClick={onMessage}>
                  <MessageCircle className="w-4 h-4" />
                </Button>
              )}
              <Link to={`/profile/${client.user_id}`}>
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
