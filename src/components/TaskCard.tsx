import { MapPin, Clock, LucideIcon, AlertCircle, Sparkles, Mail, Calendar } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn, formatTaskBudget, TaskBudgetData } from "@/lib/utils";
import { formatDistanceToNow, format } from "date-fns";
import { getCategoryImage } from "@/lib/categoryImages";
import { usePrefetchTaskDetails } from "@/hooks/usePrefetchTaskDetails";
import { useMemo } from "react";
import { LazyImage } from "@/components/ui/lazy-image";

interface TaskCardProps {
  title: string;
  description: string;
  taskId?: string; // Optional task ID for prefetching
  budget?: string; // Legacy support - pre-formatted budget string
  budgetData?: TaskBudgetData; // New: raw budget data for formatting
  acceptedBidAmount?: number | null; // New: accepted bid amount to display instead
  distance?: string;
  category: string;
  categorySlug?: string | null;
  categoryIcon?: LucideIcon;
  urgency?: "urgent" | "normal";
  bidCount?: number;
  className?: string;
  image?: string;
  status?: string;
  postedAt?: Date;
  isNew?: boolean;
  isInvited?: boolean;
  hasUserBid?: boolean;
  isOwner?: boolean; // Hide priority badges for task owner
  neededBy?: string | null; // Date string or null for flexible
}
import { getStatusColorClasses, getStatusLabel } from "@/lib/taskStatusUtils";

export const TaskCard = ({
  title,
  description,
  taskId,
  budget,
  budgetData,
  acceptedBidAmount,
  distance,
  category,
  categorySlug,
  categoryIcon: CategoryIcon,
  urgency = "normal",
  bidCount = 0,
  className,
  image,
  status = "Open",
  postedAt,
  isNew = false,
  isInvited = false,
  hasUserBid = false,
  isOwner = false,
  neededBy,
}: TaskCardProps) => {
  const { prefetchOnHover } = usePrefetchTaskDetails();
  
  // Memoize hover handlers to prevent re-creation
  const hoverHandlers = useMemo(() => {
    if (!taskId) return {};
    return prefetchOnHover(taskId);
  }, [taskId, prefetchOnHover]);
  
  // Get category placeholder image if no task image
  const displayImage = image || getCategoryImage(categorySlug);
  
  // Don't show invited styling if user has already bid on this task
  const showInvited = isInvited && !hasUserBid;
  
  // Format budget - prefer budgetData if provided, otherwise use legacy budget string
  const displayBudget = budgetData 
    ? formatTaskBudget(budgetData, acceptedBidAmount)
    : budget || 'Budget TBD';
  
  // Check if task is in a terminal state
  const terminalStatuses = ['completed', 'cancelled', 'cancelled_pending_refund'];
  const isTerminal = terminalStatuses.includes(status.toLowerCase());
  
  // Check if task is still open for bidding (only show bid count for open tasks)
  const isOpenForBidding = status.toLowerCase() === 'open';
  
  return (
    <div
      className={cn(
        "bg-card rounded-xl border transition-smooth hover:shadow-card active:scale-[0.99] cursor-pointer shadow-card relative",
        !isTerminal && showInvited ? "border-violet-500/50 ring-1 ring-violet-500/20" : 
        !isTerminal && urgency === "urgent" ? "border-warning/50" : 
        !isTerminal && isNew ? "border-green-500/50" : "border-border",
        className,
      )}
      {...hoverHandlers}
    >
      {/* Priority badge - top right corner: Invited > Urgent > (New is top left) */}
      {/* Hide urgent/new badges for terminal statuses and for task owner */}
      {(() => {
        // Don't show priority badges to the task owner
        if (isOwner) return null;
        
        if (showInvited && !isTerminal) {
          return (
            <div className="absolute -top-3 -right-1 z-10 animate-fade-in">
              <Badge
                className="shrink-0 rounded-full text-[8px] px-1.5 py-0.5 shadow-sm gap-0.5 bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-500 hover:to-purple-600 text-white border-0"
              >
                <Mail className="h-2.5 w-2.5" />
                Invited
              </Badge>
            </div>
          );
        }
        if (urgency === "urgent" && !isTerminal) {
          return (
            <div className="absolute -top-3 -right-1 z-10">
              <Badge
                variant="destructive"
                className="shrink-0 rounded-full text-[8px] px-1.5 py-0.5 shadow-sm gap-0.5 animate-pulse"
              >
                <AlertCircle className="h-2.5 w-2.5" />
                Urgent
              </Badge>
            </div>
          );
        }
        if (isNew && !isTerminal) {
          return (
            <div className="absolute -top-3 -right-1 z-10 animate-fade-in">
              <Badge
                className="shrink-0 rounded-full text-[8px] px-1.5 py-0.5 shadow-sm gap-0.5 bg-green-500 hover:bg-green-500 text-white border-green-600 border"
              >
                <Sparkles className="h-2.5 w-2.5" />
                New
              </Badge>
            </div>
          );
        }
        return null;
      })()}

      <div className="flex h-24 lg:h-auto lg:flex-col">
        {/* Image - Left Side Full Height attached to edges (top on desktop) */}
        <LazyImage 
          src={displayImage} 
          alt={title} 
          containerClassName="w-20 lg:w-full h-full lg:h-48 rounded-l-xl lg:rounded-l-none lg:rounded-t-xl flex-shrink-0 border-r border-border/30 lg:border-r-0 lg:border-b lg:border-border/30"
          className="w-full h-full object-cover"
        />

        {/* Content */}
        <div className="flex-1 min-w-0 flex flex-col justify-between h-full p-2.5 lg:p-5">
          {/* Top section - Title */}
          <div className="pr-7 lg:pr-0">
            <h3 className="font-bold text-sm lg:text-2xl text-foreground line-clamp-2 leading-tight">{title}</h3>
            {/* Description - Desktop only */}
            <p className="hidden lg:block text-base text-muted-foreground mt-2 line-clamp-2">{description}</p>
          </div>

          {/* Category - Desktop only */}
          <div className="hidden lg:flex items-center gap-1.5 mt-3">
            {CategoryIcon && <CategoryIcon className="w-4 h-4 text-primary" />}
            <span className="text-sm font-medium text-primary">{category}</span>
          </div>

          {/* Middle section - Posted time & Needed by */}
          <div className="flex flex-col gap-0.5 lg:gap-1 lg:mt-3">
            <div className="flex items-center gap-1.5 text-[11px] lg:text-base text-muted-foreground">
              {postedAt && (
                <div className="flex items-center gap-0.5 lg:gap-1.5">
                  <Clock className="w-3 h-3 lg:w-5 lg:h-5" />
                  <span>
                    {formatDistanceToNow(postedAt, {
                      addSuffix: true,
                    })}
                  </span>
                </div>
              )}

              {bidCount > 0 && isOpenForBidding && (
                <span className="text-[11px] lg:text-base font-medium text-primary">
                  {bidCount} {bidCount === 1 ? "offer" : "offers"}
                </span>
              )}
            </div>
            
            {/* Needed by row */}
            <div className="flex items-center gap-0.5 lg:gap-1.5 text-[11px] lg:text-base text-muted-foreground">
              <Calendar className="w-3 h-3 lg:w-5 lg:h-5" />
              <span>
                {neededBy ? format(new Date(neededBy), "d MMM yyyy") : "Flexible"}
              </span>
            </div>
          </div>
          
          {/* Budget */}
          <div className="mb-1">
            <span className="text-sm lg:text-2xl font-bold text-primary flex-shrink-0">{displayBudget}</span>
          </div>

          {/* Bottom section - Distance & Status */}
          <div className="flex items-center justify-between gap-2 lg:mt-2">
            <div className="flex items-center gap-1.5 lg:gap-2 text-xs lg:text-base text-muted-foreground min-w-0 flex-1">
              {distance && (
                <div className="flex items-center gap-0.5 lg:gap-1.5 min-w-0 overflow-hidden">
                  <MapPin className="w-3.5 h-3.5 lg:w-5 lg:h-5 flex-shrink-0" />
                  <span className="truncate">{distance}</span>
                </div>
              )}
            </div>
            <Badge
              variant="outline"
              className={cn("rounded-full text-[10px] lg:text-base px-2 lg:px-4 py-0.5 lg:py-1 border font-medium", getStatusColorClasses(status))}
            >
              {getStatusLabel(status)}
            </Badge>
          </div>
        </div>
      </div>
    </div>
  );
};
