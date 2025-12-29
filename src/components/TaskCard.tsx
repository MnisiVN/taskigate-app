import { MapPin, Clock, LucideIcon, AlertCircle, Sparkles, Mail } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn, formatTaskBudget, TaskBudgetData } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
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
}
const getStatusColor = (status: string): string => {
  const statusLower = status.toLowerCase().replace(/\s+/g, "_");

  // Color mapping for each status
  const colorMap: Record<string, string> = {
    // Blue - open/available
    open: "bg-blue-500/10 text-blue-600 border-blue-500/20",
    // Indigo - assigned/in progress states
    assigned: "bg-indigo-500/10 text-indigo-600 border-indigo-500/20",
    funded: "bg-indigo-500/10 text-indigo-600 border-indigo-500/20",
    in_escrow: "bg-indigo-500/10 text-indigo-600 border-indigo-500/20",
    in_progress: "bg-indigo-500/10 text-indigo-600 border-indigo-500/20",
    // Orange - awaiting client action
    completion_requested: "bg-orange-500/10 text-orange-600 border-orange-500/20",
    awaiting_review: "bg-orange-500/10 text-orange-600 border-orange-500/20",
    // Green - completed successfully
    completed: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
    // Red - disputes/escalated
    disputed: "bg-red-500/10 text-red-600 border-red-500/20",
    escalated: "bg-red-500/10 text-red-600 border-red-500/20",
    // Gray - cancelled/inactive
    cancelled: "bg-gray-500/10 text-gray-600 border-gray-500/20",
    cancelled_pending_refund: "bg-gray-500/10 text-gray-600 border-gray-500/20",
    // Rose - issue raised
    amendment_requested: "bg-rose-500/10 text-rose-600 border-rose-500/20",
    // Teal - issue resolved
    amendment_approved: "bg-teal-500/10 text-teal-600 border-teal-500/20",
  };
  return colorMap[statusLower] || "bg-muted text-muted-foreground border-border";
};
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
  
  return (
    <div
      className={cn(
        "bg-card rounded-xl border transition-smooth hover:shadow-card active:scale-[0.99] cursor-pointer shadow-card relative",
        showInvited ? "border-violet-500/50 ring-1 ring-violet-500/20" : urgency === "urgent" ? "border-warning/50" : isNew ? "border-green-500/50" : "border-border",
        className,
      )}
      {...hoverHandlers}
    >
      {/* Priority badge - top right corner: Invited > Urgent > (New is top left) */}
      {showInvited ? (
        <div className="absolute -top-3 -right-1 z-10 animate-fade-in">
          <Badge
            className="shrink-0 rounded-full text-[8px] px-1.5 py-0.5 shadow-sm gap-0.5 bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-500 hover:to-purple-600 text-white border-0"
          >
            <Mail className="h-2.5 w-2.5" />
            Invited
          </Badge>
        </div>
      ) : urgency === "urgent" ? (
        <div className="absolute -top-3 -right-1 z-10">
          <Badge
            variant="destructive"
            className="shrink-0 rounded-full text-[8px] px-1.5 py-0.5 shadow-sm gap-0.5 animate-pulse"
          >
            <AlertCircle className="h-2.5 w-2.5" />
            Urgent
          </Badge>
        </div>
      ) : isNew ? (
        <div className="absolute -top-3 -right-1 z-10 animate-fade-in">
          <Badge
            className="shrink-0 rounded-full text-[8px] px-1.5 py-0.5 shadow-sm gap-0.5 bg-green-500 hover:bg-green-500 text-white border-green-600 border"
          >
            <Sparkles className="h-2.5 w-2.5" />
            New
          </Badge>
        </div>
      ) : null}

      <div className="flex h-24 lg:h-auto lg:flex-col">
        {/* Image - Left Side Full Height attached to edges (top on desktop) */}
        <LazyImage 
          src={displayImage} 
          alt={title} 
          containerClassName="w-20 lg:w-full h-full lg:h-48 rounded-l-xl lg:rounded-l-none lg:rounded-t-xl flex-shrink-0"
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

          {/* Middle section - Posted time & Status */}
          <div className="flex items-center justify-between gap-1.5 mb-1 lg:mt-3">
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

              {bidCount > 0 && (
                <span className="text-[11px] lg:text-base font-medium text-primary">
                  {bidCount} {bidCount === 1 ? "bid" : "bids"}
                </span>
              )}
            </div>
            
            <Badge
              variant="outline"
              className={cn("rounded-full text-[10px] lg:text-base px-2 lg:px-4 py-0.5 lg:py-1 border font-medium", getStatusColor(status))}
            >
              {status}
            </Badge>
          </div>

          {/* Bottom section - Distance & Budget */}
          <div className="flex items-center justify-between gap-2 lg:mt-2">
            <div className="flex items-center gap-1.5 lg:gap-2 text-xs lg:text-base text-muted-foreground min-w-0 flex-1">
              {distance && (
                <div className="flex items-center gap-0.5 lg:gap-1.5 min-w-0 overflow-hidden">
                  <MapPin className="w-3.5 h-3.5 lg:w-5 lg:h-5 flex-shrink-0" />
                  <span className="truncate">{distance}</span>
                </div>
              )}
            </div>
            <span className="text-sm lg:text-2xl font-bold text-primary flex-shrink-0">{displayBudget}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
