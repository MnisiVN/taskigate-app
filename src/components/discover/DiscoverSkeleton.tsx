import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { SidebarNav } from "@/components/layout/SidebarNav";
import { BottomNav } from "@/components/BottomNav";
import { Search, SlidersHorizontal } from "lucide-react";

// Single task card skeleton (horizontal layout for Discover)
export const TaskCardSkeleton = ({ className }: { className?: string }) => (
  <div className={cn("bg-card rounded-xl border border-border overflow-hidden", className)}>
    <div className="flex h-24 lg:h-auto lg:flex-col">
      {/* Image skeleton - matches TaskCard w-20 on mobile, full width on desktop */}
      <Skeleton className="w-20 lg:w-full h-full lg:h-48 rounded-l-xl lg:rounded-l-none lg:rounded-t-xl flex-shrink-0" />
      
      {/* Content skeleton */}
      <div className="flex-1 flex flex-col justify-between p-2.5 lg:p-5 min-w-0">
        {/* Title row with budget */}
        <div className="flex items-start justify-between gap-2 pr-2.5 lg:pr-0">
          <Skeleton className="h-4 lg:h-6 w-3/5" />
          <Skeleton className="h-4 w-20 flex-shrink-0" />
        </div>
        
        {/* Category - Desktop only */}
        <div className="hidden lg:flex items-center gap-1.5 mt-3">
          <Skeleton className="w-4 h-4 rounded" />
          <Skeleton className="h-4 w-20" />
        </div>
        
        {/* Time & date type */}
        <div className="flex items-center gap-2 lg:mt-3">
          <Skeleton className="h-3 lg:h-4 w-20" />
          <Skeleton className="h-3 lg:h-4 w-14" />
        </div>
        
        {/* Location & status badge row */}
        <div className="flex items-center justify-between pr-2.5 lg:pr-0 lg:mt-2">
          <Skeleton className="h-3 lg:h-4 w-40" />
          <Skeleton className="h-5 lg:h-7 w-12 lg:w-16 rounded-full" />
        </div>
      </div>
    </div>
  </div>
);

// Complete Discover page skeleton (used by RouteAwareSkeleton for Suspense fallback)
export const DiscoverPageSkeleton = () => (
  <>
    <SidebarNav />
    <div className="min-h-screen bg-background pb-20 lg:pb-6 lg:pl-64">
      {/* Header - matches Discover.tsx */}
      <div className="bg-primary-solid px-3 py-3 flex flex-col gap-2.5 border-b border-border sticky top-0 z-20">
        <div className="max-w-[375px] md:max-w-3xl lg:max-w-none lg:px-8 mx-auto w-full flex items-center gap-2">
          <div className="flex-1 relative">
            <div className="pl-10 pr-10 h-10 bg-card border border-border rounded-full flex items-center">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-muted-foreground" />
              <span className="text-muted-foreground text-sm">Search tasks, services, locations...</span>
            </div>
          </div>
          {/* Filter button */}
          <div className="relative h-8 w-8 flex items-center justify-center rounded-xl bg-card border border-border">
            <SlidersHorizontal className="w-[18px] h-[18px] text-muted-foreground" />
          </div>
        </div>
      </div>

      {/* Quick filter chips skeleton */}
      <div className="border-b border-border">
        <div className="max-w-[375px] md:max-w-3xl lg:max-w-none lg:px-8 mx-auto px-[9px] py-3">
          <div className="flex gap-2 overflow-x-hidden">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="h-8 w-20 rounded-full flex-shrink-0" />
            ))}
          </div>
        </div>
      </div>

      {/* Task list skeleton */}
      <div className="max-w-[375px] md:max-w-3xl lg:max-w-none lg:px-8 mx-auto py-4 space-y-6">
        <div className="px-3 space-y-2 lg:space-y-0 lg:grid lg:grid-cols-3 xl:grid-cols-4 lg:gap-4">
          {[...Array(10)].map((_, i) => (
            <TaskCardSkeleton key={i} />
          ))}
        </div>
      </div>
    </div>
    <BottomNav />
  </>
);
