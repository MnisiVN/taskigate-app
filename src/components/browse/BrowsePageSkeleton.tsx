import { Skeleton } from "@/components/ui/skeleton";
import { TaskCardSkeleton } from "@/components/dashboard/TaskCardSkeleton";

export const BrowseFilterSkeleton = () => {
  return (
    <div className="border-b border-primary-foreground/20 bg-primary sticky top-16 z-50">
      <div className="w-full px-4 py-3">
        <div className="flex flex-col lg:flex-row gap-3">
          {/* Search + Mobile Filter Row */}
          <div className="flex gap-2 flex-1">
            <Skeleton className="h-10 flex-1 max-w-full lg:max-w-xs bg-primary-foreground/10" />
            <Skeleton className="h-10 w-10 lg:hidden bg-primary-foreground/10" />
          </div>

          {/* Desktop Filters */}
          <div className="hidden lg:flex gap-2">
            <Skeleton className="h-10 w-[220px] bg-primary-foreground/10" />
            <Skeleton className="h-10 w-[280px] bg-primary-foreground/10" />
            <Skeleton className="h-10 w-[140px] bg-primary-foreground/10" />
            <Skeleton className="h-10 w-10 bg-primary-foreground/10 rounded-md" />
            <Skeleton className="h-10 w-[140px] bg-primary-foreground/10" />
          </div>
        </div>
      </div>
    </div>
  );
};

export const BrowseContentSkeleton = () => {
  return (
    <div className="w-full px-4 py-6">
      <div className="grid lg:grid-cols-[35fr_65fr] gap-6">
        {/* Tasks List Skeleton */}
        <div className="lg:h-[calc(100vh-12rem)] lg:overflow-y-auto lg:pr-4">
          <div className="space-y-4">
            <TaskCardSkeleton />
            <TaskCardSkeleton />
            <TaskCardSkeleton />
            <TaskCardSkeleton />
            <TaskCardSkeleton />
          </div>
        </div>

        {/* Map/Details Skeleton - Desktop only */}
        <div className="hidden lg:block sticky top-[calc(4rem+theme(spacing.16))] h-[calc(100vh-12rem)]">
          <div className="bg-card border border-border rounded-xl h-full p-6">
            <div className="space-y-4">
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
              <div className="grid grid-cols-2 gap-4 pt-4">
                <Skeleton className="h-24 rounded-lg" />
                <Skeleton className="h-24 rounded-lg" />
              </div>
              <Skeleton className="h-64 w-full rounded-lg mt-6" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
