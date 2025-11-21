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
  <div className="bg-card rounded-lg border border-border overflow-hidden p-3">
    <div className="flex gap-3">
      <Skeleton className="w-24 h-24 rounded-lg flex-shrink-0" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-full" />
        <div className="flex gap-1.5">
          <Skeleton className="h-5 w-16 rounded-full" />
          <Skeleton className="h-5 w-12 rounded-full" />
        </div>
        <div className="flex justify-between">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-4 w-16" />
        </div>
      </div>
    </div>
  </div>
);

export const TaskListSkeleton = () => (
  <div className="space-y-2 px-[9px]">
    {Array.from({ length: 3 }).map((_, i) => (
      <TaskCardSkeleton key={i} />
    ))}
  </div>
);
