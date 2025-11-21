import { Clock, ClipboardList, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import { TaskStatusBadge } from "@/components/task/TaskStatusBadge";
import type { Database } from "@/integrations/supabase/types";

type TaskStatus = Database['public']['Enums']['task_status'];

interface TaskCardProps {
  title: string;
  category: string;
  budget: number;
  status: TaskStatus;
  isUrgent?: boolean;
  createdAt?: string;
  bidCount?: number;
  taskerInfo?: {
    name: string;
    avatar: string | null;
  } | null;
  className?: string;
  onClick?: () => void;
}

export const TaskCard = ({
  title,
  category,
  budget,
  status,
  isUrgent = false,
  createdAt,
  bidCount = 0,
  taskerInfo,
  className,
  onClick,
}: TaskCardProps) => {
  return (
    <div
      className={cn(
        "group relative bg-gradient-to-br from-card to-card/80 rounded-2xl border border-border/60 overflow-hidden transition-all duration-300 hover:shadow-elegant hover:border-primary/20 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer",
        className
      )}
      onClick={onClick}
    >
      {/* Gradient accent bar */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-primary opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      
      <div className="p-4 space-y-3">
        {/* Header */}
        <div className="flex items-start gap-3">
          {/* Icon area */}
          <div className="w-12 h-12 rounded-xl bg-gradient-primary/10 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform duration-300">
            <TrendingUp className="w-5 h-5 text-primary" />
          </div>
          
          {/* Title & Status */}
          <div className="flex-1 min-w-0 space-y-1.5">
            <h3 className="font-bold text-base text-foreground line-clamp-2 leading-snug group-hover:text-primary transition-colors">
              {title}
            </h3>
            <div className="flex items-center gap-2 flex-wrap">
              <TaskStatusBadge status={status} size="sm" />
              {isUrgent && (
                <Badge variant="destructive" className="rounded-full text-[10px] px-2 py-0.5 font-semibold">
                  Urgent
                </Badge>
              )}
            </div>
          </div>
        </div>

        {/* Category */}
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="rounded-full text-xs px-3 py-1 font-medium">
            {category}
          </Badge>
        </div>

        {/* Bids or Tasker Info */}
        {taskerInfo ? (
          <div className="flex items-center gap-2 py-1 px-3 bg-muted/50 rounded-lg">
            <Avatar className="h-6 w-6 border-2 border-background">
              <AvatarImage src={taskerInfo.avatar || undefined} />
              <AvatarFallback className="text-xs font-semibold bg-primary/10 text-primary">
                {taskerInfo.name[0]}
              </AvatarFallback>
            </Avatar>
            <span className="text-xs font-medium text-muted-foreground">{taskerInfo.name}</span>
          </div>
        ) : bidCount > 0 && (
          <div className="flex items-center gap-2 py-1 px-3 bg-muted/50 rounded-lg">
            <ClipboardList className="w-4 h-4 text-primary" />
            <span className="text-xs font-semibold text-foreground">
              {bidCount} {bidCount === 1 ? 'bid' : 'bids'} received
            </span>
          </div>
        )}

        {/* Footer - Budget & Time */}
        <div className="flex items-center justify-between pt-2 border-t border-border/50">
          <div className="flex flex-col gap-0.5">
            <span className="text-xs text-muted-foreground font-medium">Budget</span>
            <span className="text-xl font-bold text-primary">R{budget}</span>
          </div>
          
          {createdAt && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted/30 px-3 py-1.5 rounded-lg">
              <Clock className="w-3.5 h-3.5" />
              <span className="font-medium">
                {formatDistanceToNow(new Date(createdAt), { addSuffix: true })}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
