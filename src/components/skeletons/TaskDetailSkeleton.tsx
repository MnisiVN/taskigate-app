import { Skeleton } from "@/components/ui/skeleton";

// Task detail header skeleton
export const TaskDetailHeaderSkeleton = () => (
  <div className="bg-card border-b border-border p-4 flex items-center gap-3">
    <Skeleton className="h-10 w-10 rounded-xl" />
    <div className="flex-1">
      <Skeleton className="h-5 w-48" />
    </div>
    <Skeleton className="h-10 w-10 rounded-xl" />
  </div>
);

// Photo carousel skeleton
export const PhotoCarouselSkeleton = () => (
  <div className="relative">
    <Skeleton className="w-full aspect-[16/9]" />
    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
      {[1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-2 w-2 rounded-full" />
      ))}
    </div>
  </div>
);

// Task info section skeleton
export const TaskInfoSkeleton = () => (
  <div className="bg-white p-4 space-y-3">
    {/* Title and status */}
    <div className="flex items-start justify-between">
      <div className="flex-1">
        <Skeleton className="h-6 w-3/4 mb-2" />
        <Skeleton className="h-5 w-20 rounded-full" />
      </div>
      <Skeleton className="h-7 w-24" />
    </div>
    
    {/* Stats row */}
    <div className="flex items-center gap-4 pt-2 border-t border-border">
      <div className="flex items-center gap-1.5">
        <Skeleton className="h-4 w-4 rounded" />
        <Skeleton className="h-4 w-20" />
      </div>
      <div className="flex items-center gap-1.5">
        <Skeleton className="h-4 w-4 rounded" />
        <Skeleton className="h-4 w-16" />
      </div>
      <div className="flex items-center gap-1.5">
        <Skeleton className="h-4 w-4 rounded" />
        <Skeleton className="h-4 w-12" />
      </div>
    </div>
  </div>
);

// Task section skeleton
export const TaskSectionCardSkeleton = ({ lines = 3 }: { lines?: number }) => (
  <div className="bg-white p-4">
    <Skeleton className="h-5 w-28 mb-3" />
    <div className="space-y-2">
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className="h-4" style={{ width: `${100 - i * 10}%` }} />
      ))}
    </div>
  </div>
);

// Client/Tasker card skeleton
export const PersonCardSkeleton = () => (
  <div className="bg-white p-4">
    <Skeleton className="h-5 w-24 mb-3" />
    <div className="flex items-center gap-3">
      <Skeleton className="h-12 w-12 rounded-full" />
      <div className="flex-1">
        <Skeleton className="h-4 w-32 mb-1" />
        <div className="flex items-center gap-1">
          <Skeleton className="h-3 w-3 rounded" />
          <Skeleton className="h-3 w-16" />
        </div>
      </div>
      <Skeleton className="h-9 w-9 rounded-xl" />
    </div>
  </div>
);

// Bid card skeleton
export const BidCardSkeleton = () => (
  <div className="bg-card rounded-xl border border-border p-4">
    <div className="flex items-start gap-3">
      <Skeleton className="h-10 w-10 rounded-full" />
      <div className="flex-1">
        <div className="flex items-center justify-between mb-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-5 w-20" />
        </div>
        <Skeleton className="h-3 w-full mb-1" />
        <Skeleton className="h-3 w-3/4" />
        <div className="flex items-center gap-3 mt-2">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-20" />
        </div>
      </div>
    </div>
  </div>
);

// Bids preview skeleton
export const BidsPreviewSkeleton = () => (
  <div className="bg-white p-4">
    <div className="flex items-center justify-between mb-3">
      <Skeleton className="h-5 w-16" />
      <Skeleton className="h-4 w-20" />
    </div>
    <div className="space-y-3">
      <BidCardSkeleton />
      <BidCardSkeleton />
    </div>
  </div>
);

// Full task detail skeleton
export const TaskDetailSkeleton = () => (
  <div className="min-h-screen pb-20 lg:pb-6 lg:pl-64 bg-background animate-fade-in">
    <TaskDetailHeaderSkeleton />
    <PhotoCarouselSkeleton />
    
    <div className="h-2 bg-background" />
    <TaskInfoSkeleton />
    
    <div className="h-2 bg-background" />
    <TaskSectionCardSkeleton lines={4} />
    
    <div className="h-2 bg-background" />
    <TaskSectionCardSkeleton lines={2} />
    
    <div className="h-2 bg-background" />
    <PersonCardSkeleton />
    
    <div className="h-2 bg-background" />
    <BidsPreviewSkeleton />
    
    {/* Sticky bottom bar */}
    <div className="fixed bottom-0 left-0 right-0 bg-card border-t border-border p-4">
      <div className="flex gap-3">
        <Skeleton className="h-12 flex-1 rounded-xl" />
        <Skeleton className="h-12 w-12 rounded-xl" />
      </div>
    </div>
  </div>
);

// Bid details skeleton
export const BidDetailsSkeleton = () => (
  <div className="min-h-screen pb-20 lg:pb-6 lg:pl-64 bg-background p-4 space-y-4 animate-fade-in">
    {/* Header */}
    <div className="flex items-center gap-3">
      <Skeleton className="h-10 w-10 rounded-xl" />
      <Skeleton className="h-6 w-32" />
    </div>
    
    {/* Bidder card */}
    <div className="bg-card rounded-xl border border-border p-4">
      <div className="flex items-center gap-4">
        <Skeleton className="h-16 w-16 rounded-full" />
        <div className="flex-1">
          <Skeleton className="h-5 w-32 mb-2" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-4 w-4 rounded" />
            <Skeleton className="h-4 w-20" />
          </div>
        </div>
      </div>
    </div>
    
    {/* Bid details */}
    <div className="bg-card rounded-xl border border-border p-4 space-y-3">
      <div className="flex items-center justify-between">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-6 w-24" />
      </div>
      <div className="flex items-center justify-between">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-4 w-16" />
      </div>
      <Skeleton className="h-px w-full bg-border" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-3/4" />
    </div>
    
    {/* Action buttons */}
    <div className="flex gap-3">
      <Skeleton className="h-12 flex-1 rounded-xl" />
      <Skeleton className="h-12 flex-1 rounded-xl" />
    </div>
  </div>
);
