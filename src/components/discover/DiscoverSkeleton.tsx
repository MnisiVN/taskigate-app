import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export const CategorySkeleton = () => (
  <div className="flex gap-2 px-4 py-3 overflow-x-auto">
    {Array.from({ length: 6 }).map((_, i) => (
      <div key={i} className="flex flex-col items-center gap-1.5 px-3 py-2">
        <Skeleton className="h-5 w-5 rounded-full" />
        <Skeleton className="h-3 w-12" />
      </div>
    ))}
  </div>
);

export const TaskCardSkeleton = ({ className }: { className?: string }) => (
  <div className={cn("bg-card rounded-xl border border-border overflow-hidden", className)}>
    <div className="flex h-24 lg:h-auto lg:flex-col">
      {/* Image skeleton - matches TaskCard w-20 on mobile, full width on desktop */}
      <Skeleton className="w-20 lg:w-full h-full lg:h-48 rounded-l-xl lg:rounded-l-none lg:rounded-t-xl flex-shrink-0" />
      
      {/* Content skeleton */}
      <div className="flex-1 flex flex-col justify-between p-2.5 lg:p-5">
        {/* Title */}
        <div className="pr-7 lg:pr-0">
          <Skeleton className="h-4 lg:h-6 w-3/4" />
          <Skeleton className="hidden lg:block h-4 w-full mt-2" />
        </div>
        
        {/* Category - Desktop only */}
        <div className="hidden lg:flex items-center gap-1.5 mt-3">
          <Skeleton className="w-4 h-4 rounded" />
          <Skeleton className="h-4 w-20" />
        </div>
        
        {/* Middle - time & status */}
        <div className="flex items-center justify-between gap-1.5 mb-1 lg:mt-3">
          <div className="flex items-center gap-2">
            <Skeleton className="h-3 lg:h-4 w-16" />
            <Skeleton className="h-3 lg:h-4 w-12" />
          </div>
          <Skeleton className="h-5 lg:h-7 w-14 lg:w-20 rounded-full" />
        </div>
        
        {/* Bottom - location & budget */}
        <div className="flex items-center justify-between lg:mt-2">
          <Skeleton className="h-3 lg:h-4 w-20" />
          <Skeleton className="h-4 lg:h-6 w-14" />
        </div>
      </div>
    </div>
  </div>
);

export const TaskListSkeleton = ({ count = 8 }: { count?: number }) => (
  <div className="min-h-screen pb-20 lg:pb-6 lg:pl-64 space-y-2 px-[9px] py-4 lg:grid lg:grid-cols-3 xl:grid-cols-4 lg:gap-4 lg:space-y-0 lg:px-4">
    {Array.from({ length: count }).map((_, i) => (
      <TaskCardSkeleton key={i} />
    ))}
  </div>
);
