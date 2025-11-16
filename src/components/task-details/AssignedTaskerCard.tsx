import { Star, Check, MessageSquare, Calendar, Clock } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { OnlineIndicator } from "@/components/OnlineIndicator";
import { usePresence } from "@/hooks/usePresence";
import { formatDistanceToNow } from "date-fns";

interface AssignedTaskerCardProps {
  tasker: {
    first_name?: string;
    last_name?: string;
    avatar_url?: string;
    rating?: number;
    total_reviews?: number;
    tier?: string;
    id?: string;
    last_seen_at?: string;
  };
  bidAmount: number;
  bidMessage?: string;
  timeEstimate?: string;
  onMessageClick?: () => void;
  showMessageButton?: boolean;
  title?: string;
  etaDays?: number;
}

export const AssignedTaskerCard = ({
  tasker,
  bidAmount,
  bidMessage,
  timeEstimate,
  onMessageClick,
  showMessageButton = false,
  title = "Assigned Tasker",
  etaDays,
}: AssignedTaskerCardProps) => {
  const { onlineUsers } = usePresence();
  const isOnline = tasker.id ? onlineUsers.has(tasker.id) : false;
  const lastSeen = tasker.last_seen_at 
    ? formatDistanceToNow(new Date(tasker.last_seen_at), { addSuffix: true })
    : '2 min ago';

  return (
    <div className="bg-card rounded-xl p-4 shadow-sm border border-border">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg md:text-xl font-semibold text-foreground">{title}</h2>
        <span className="px-2 md:px-3 py-1 bg-success/10 text-success text-xs md:text-sm font-medium rounded-full">
          <Check className="inline h-3 w-3 mr-1" />
          Assigned
        </span>
      </div>
      
      <div className="bg-gradient-to-r from-success/5 to-success/10 rounded-lg p-3 md:p-4 border border-success/20">
        <div className="flex items-center space-x-3 mb-3">
          <div className="w-12 h-12 md:w-14 md:h-14 rounded-full overflow-hidden relative flex-shrink-0">
            <Avatar className="w-full h-full">
              <AvatarImage src={tasker.avatar_url || ''} />
              <AvatarFallback>
                {tasker.first_name?.[0]}{tasker.last_name?.[0]}
              </AvatarFallback>
            </Avatar>
            {tasker.id && <OnlineIndicator userId={tasker.id} />}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-base md:text-xl font-medium text-foreground">
              {tasker.first_name} {tasker.last_name}
            </p>
            <div className="flex items-center text-xs md:text-sm text-muted-foreground">
              <Star className="h-3 w-3 md:h-4 md:w-4 text-warning mr-1 fill-warning" />
              <span>
                {tasker.rating 
                  ? `${Number(tasker.rating).toFixed(1)} (${tasker.total_reviews || 0} reviews)`
                  : 'New Tasker'}
              </span>
            </div>
          </div>
          <div className="text-right flex-shrink-0">
            <div className="text-xl md:text-2xl font-bold text-success">R{bidAmount}</div>
            {etaDays && (
              <div className="text-xs md:text-sm text-muted-foreground">
                {etaDays} {etaDays === 1 ? 'day' : 'days'}
              </div>
            )}
          </div>
        </div>

        {bidMessage && (
          <div className="text-sm md:text-base text-foreground mb-3 italic leading-relaxed">
            "{bidMessage}"
          </div>
        )}

        <div className="space-y-2 text-sm md:text-base text-muted-foreground">
          <div className="flex items-center justify-between">
            <span>Available to start:</span>
            <span className="font-medium text-success">Today</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Estimated completion:</span>
            <span className="font-medium text-foreground">
              {etaDays ? `${etaDays} ${etaDays === 1 ? 'day' : 'days'}` : 'Flexible'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>Last seen:</span>
            <span className={`font-medium ${isOnline ? 'text-success' : 'text-muted-foreground'}`}>
              {isOnline ? 'Online now' : lastSeen}
            </span>
          </div>
        </div>
      </div>
      
      {showMessageButton && onMessageClick && (
        <div className="mt-3">
          <Button 
            variant="outline"
            className="w-full bg-card text-foreground border-border hover:bg-accent" 
            onClick={onMessageClick}
          >
            <MessageSquare className="h-4 w-4 mr-2" />
            Message {tasker.first_name}
          </Button>
        </div>
      )}
    </div>
  );
};
