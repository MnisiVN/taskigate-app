import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface TaskCardSkeletonProps {
  className?: string;
  variant?: "default" | "horizontal" | "compact" | "myTasks";
}

export const TaskCardSkeleton = ({ className, variant = "default" }: TaskCardSkeletonProps) => {
  if (variant === "compact") {
    return (
      <div className={cn("bg-card rounded-xl border border-border overflow-hidden min-w-[260px]", className)}>
        <div className="flex h-24">
          <Skeleton className="w-20 h-full rounded-l-xl flex-shrink-0" />
          <div className="flex-1 flex flex-col justify-between p-2.5">
            <Skeleton className="h-4 w-3/4" />
            <div className="flex items-center gap-2">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-3 w-12" />
            </div>
            <div className="flex items-center justify-between">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-4 w-14" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // MyTasks variant - text-only cards matching MyTasks page layout
  if (variant === "myTasks") {
    return (
      <div className={cn("bg-card rounded-xl border border-border p-3 lg:p-5 relative", className)}>
        <div className="space-y-1.5 lg:space-y-2">
          {/* Row 1: Title + Budget */}
          <div className="flex items-start justify-between gap-2">
            <Skeleton className="h-[14px] lg:h-6 w-3/5" />
            <Skeleton className="h-4 lg:h-6 w-16 lg:w-20 flex-shrink-0" />
          </div>
          
          {/* Row 2: Category icon + name */}
          <div className="flex items-center gap-1.5">
            <Skeleton className="h-3.5 w-3.5 lg:h-4 lg:w-4 rounded" />
            <Skeleton className="h-3 lg:h-4 w-28 lg:w-36" />
          </div>
          
          {/* Row 3: Description (2 lines) */}
          <div className="space-y-1">
            <Skeleton className="h-3 lg:h-4 w-full" />
            <Skeleton className="h-3 lg:h-4 w-4/5" />
          </div>
          
          {/* Row 4: Location + Time */}
          <div className="flex items-center gap-2 lg:gap-3">
            <div className="flex items-center gap-1 lg:gap-1.5">
              <Skeleton className="h-3 w-3 lg:h-4 lg:w-4 rounded" />
              <Skeleton className="h-3 lg:h-4 w-24 lg:w-32" />
            </div>
            <div className="flex items-center gap-1 lg:gap-1.5">
              <Skeleton className="h-3 w-3 lg:h-4 lg:w-4 rounded" />
              <Skeleton className="h-3 lg:h-4 w-16 lg:w-20" />
            </div>
          </div>
          
          {/* Row 5: Status badge + bid count + avatar */}
          <div className="flex items-center justify-between mt-1 lg:mt-2">
            <div className="flex items-center gap-1.5 lg:gap-2">
              <Skeleton className="h-5 lg:h-7 w-20 lg:w-28 rounded-full" />
              <Skeleton className="h-3 lg:h-4 w-10 lg:w-14" />
            </div>
            <Skeleton className="h-6 w-6 lg:h-8 lg:w-8 rounded-full" />
          </div>
        </div>
      </div>
    );
  }

  // Default variant - matches TaskCard exactly for both mobile and desktop (with image)
  return (
    <div className={cn("bg-card rounded-xl border border-border overflow-hidden relative", className)}>
      <div className="flex h-24 lg:h-auto lg:flex-col">
        {/* Image skeleton - matches TaskCard: w-20 on mobile, full width h-48 on desktop */}
        <Skeleton className="w-20 lg:w-full h-full lg:h-48 rounded-l-xl lg:rounded-l-none lg:rounded-t-xl flex-shrink-0" />
        
        {/* Content skeleton - matches TaskCard padding: p-2.5 mobile, lg:p-5 desktop */}
        <div className="flex-1 min-w-0 flex flex-col justify-between h-full p-2.5 lg:p-5">
          {/* Top section - Title only on mobile (text-sm = ~14px height) */}
          <div className="pr-7 lg:pr-0">
            <Skeleton className="h-[14px] lg:h-7 w-4/5" />
            <Skeleton className="h-[14px] lg:hidden w-3/5 mt-1" />
            {/* Description - Desktop only */}
            <Skeleton className="hidden lg:block h-4 w-full mt-2" />
            <Skeleton className="hidden lg:block h-4 w-2/3 mt-1" />
          </div>
          
          {/* Category - Desktop only */}
          <div className="hidden lg:flex items-center gap-1.5 mt-3">
            <Skeleton className="w-4 h-4 rounded" />
            <Skeleton className="h-4 w-24" />
          </div>
          
          {/* Middle section - Clock + time + bids | Status badge */}
          <div className="flex items-center justify-between gap-1.5 mb-1 lg:mt-3">
            <div className="flex items-center gap-1 lg:gap-1.5">
              <Skeleton className="w-3 h-3 lg:w-5 lg:h-5 rounded" />
              <Skeleton className="h-[11px] lg:h-4 w-14 lg:w-20" />
              <Skeleton className="h-[11px] lg:h-4 w-8 lg:w-14" />
            </div>
            {/* Status badge skeleton - rounded-full like actual badge */}
            <Skeleton className="h-[18px] lg:h-8 w-12 lg:w-24 rounded-full" />
          </div>
          
          {/* Bottom section - MapPin + distance | Budget */}
          <div className="flex items-center justify-between gap-2 lg:mt-2">
            <div className="flex items-center gap-0.5 lg:gap-1.5">
              <Skeleton className="w-3.5 h-3.5 lg:w-5 lg:h-5 rounded" />
              <Skeleton className="h-3 lg:h-4 w-16 lg:w-28" />
            </div>
            {/* Budget skeleton - text-sm font-bold on mobile */}
            <Skeleton className="h-[14px] lg:h-7 w-14 lg:w-24" />
          </div>
        </div>
      </div>
    </div>
  );
};

// For Discover page - cards with images
export const TaskCardListSkeleton = ({ count = 4, className }: { count?: number; className?: string }) => (
  <div className={cn("space-y-3 lg:grid lg:grid-cols-3 xl:grid-cols-4 lg:gap-4 lg:space-y-0", className)}>
    {Array.from({ length: count }).map((_, i) => (
      <TaskCardSkeleton key={i} />
    ))}
  </div>
);

// For MyTasks page - text-only cards
export const MyTasksCardListSkeleton = ({ count = 4, className }: { count?: number; className?: string }) => (
  <div className={cn("space-y-3 lg:grid lg:grid-cols-3 xl:grid-cols-4 lg:gap-4 lg:space-y-0", className)}>
    {Array.from({ length: count }).map((_, i) => (
      <TaskCardSkeleton key={i} variant="myTasks" />
    ))}
  </div>
);

export const TaskCardGridSkeleton = ({ count = 4, className }: { count?: number; className?: string }) => (
  <div className={cn("lg:grid lg:grid-cols-3 xl:grid-cols-4 lg:gap-4 space-y-3 lg:space-y-0", className)}>
    {Array.from({ length: count }).map((_, i) => (
      <TaskCardSkeleton key={i} />
    ))}
  </div>
);

export const TaskCardHorizontalScrollSkeleton = ({ count = 3, className }: { count?: number; className?: string }) => (
  <div className={cn("flex gap-2 overflow-x-auto scrollbar-hide", className)}>
    {Array.from({ length: count }).map((_, i) => (
      <TaskCardSkeleton key={i} variant="compact" />
    ))}
  </div>
);
