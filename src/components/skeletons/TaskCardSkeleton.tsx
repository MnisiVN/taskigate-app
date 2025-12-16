import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface TaskCardSkeletonProps {
  className?: string;
  variant?: "default" | "horizontal" | "compact";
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

  return (
    <div className={cn("bg-card rounded-xl border border-border overflow-hidden", className)}>
      <div className="flex h-24 lg:h-auto lg:flex-col">
        {/* Image skeleton - matches TaskCard dimensions */}
        <Skeleton className="w-20 lg:w-full h-full lg:h-48 rounded-l-xl lg:rounded-l-none lg:rounded-t-xl flex-shrink-0" />
        
        {/* Content skeleton */}
        <div className="flex-1 flex flex-col justify-between p-2.5 lg:p-5">
          {/* Title */}
          <div className="pr-7 lg:pr-0">
            <Skeleton className="h-4 lg:h-6 w-3/4" />
            <Skeleton className="hidden lg:block h-4 w-full mt-2" />
            <Skeleton className="hidden lg:block h-4 w-2/3 mt-1" />
          </div>
          
          {/* Category - Desktop */}
          <div className="hidden lg:flex items-center gap-1.5 mt-3">
            <Skeleton className="w-4 h-4 rounded" />
            <Skeleton className="h-4 w-20" />
          </div>
          
          {/* Middle - time & status */}
          <div className="flex items-center justify-between gap-1.5 mb-1 lg:mt-3">
            <div className="flex items-center gap-2">
              <Skeleton className="h-3 lg:h-4 w-16 lg:w-24" />
              <Skeleton className="h-3 lg:h-4 w-12" />
            </div>
            <Skeleton className="h-5 lg:h-7 w-16 lg:w-24 rounded-full" />
          </div>
          
          {/* Bottom - location & budget */}
          <div className="flex items-center justify-between lg:mt-2">
            <Skeleton className="h-3 lg:h-4 w-24 lg:w-32" />
            <Skeleton className="h-4 lg:h-7 w-16 lg:w-24" />
          </div>
        </div>
      </div>
    </div>
  );
};

export const TaskCardListSkeleton = ({ count = 4, className }: { count?: number; className?: string }) => (
  <div className={cn("space-y-2", className)}>
    {Array.from({ length: count }).map((_, i) => (
      <TaskCardSkeleton key={i} />
    ))}
  </div>
);

export const TaskCardGridSkeleton = ({ count = 4, className }: { count?: number; className?: string }) => (
  <div className={cn("lg:grid lg:grid-cols-3 xl:grid-cols-4 lg:gap-4 space-y-2 lg:space-y-0", className)}>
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
