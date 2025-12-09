import { Skeleton } from "@/components/ui/skeleton";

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

export const TaskCardSkeleton = () => (
  <div className="bg-card rounded-xl border border-border overflow-hidden">
    <div className="flex h-24">
      {/* Image skeleton - matches TaskCard w-24 */}
      <Skeleton className="w-24 h-full rounded-l-xl flex-shrink-0" />
      
      {/* Content skeleton */}
      <div className="flex-1 flex flex-col justify-between p-2.5">
        {/* Title */}
        <Skeleton className="h-4 w-3/4" />
        
        {/* Middle - category & time */}
        <div className="flex items-center gap-2">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-20" />
        </div>
        
        {/* Bottom - location & budget */}
        <div className="flex items-center justify-between">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-4 w-14" />
        </div>
      </div>
    </div>
  </div>
);

export const TaskListSkeleton = () => (
  <div className="space-y-2 px-[9px]">
    {Array.from({ length: 4 }).map((_, i) => (
      <TaskCardSkeleton key={i} />
    ))}
  </div>
);
