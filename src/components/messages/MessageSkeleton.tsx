import { Skeleton } from "@/components/ui/skeleton";

export const MessageSkeleton = () => {
  return (
    <div className="space-y-4 w-full max-w-2xl mx-auto">
      {[1, 2, 3].map((i) => (
        <div key={i} className="flex gap-2">
          <Skeleton className="h-8 w-8 rounded-full shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-16 w-full max-w-md rounded-2xl" />
          </div>
        </div>
      ))}
    </div>
  );
};
