import { Skeleton } from "@/components/ui/skeleton";

// Single conversation item skeleton
export const ConversationItemSkeleton = () => (
  <div className="flex items-center gap-3 p-3 border-b border-border">
    <Skeleton className="h-12 w-12 rounded-full flex-shrink-0" />
    <div className="flex-1 min-w-0 space-y-2">
      <div className="flex items-center justify-between">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-3 w-12" />
      </div>
      <Skeleton className="h-3 w-full" />
      <Skeleton className="h-3 w-2/3" />
    </div>
  </div>
);

// List of conversation skeletons (default 5 items)
export const ConversationSkeleton = ({ count = 5 }: { count?: number }) => {
  return (
    <div className="space-y-1">
      {Array.from({ length: count }).map((_, i) => (
        <ConversationItemSkeleton key={i} />
      ))}
    </div>
  );
};
