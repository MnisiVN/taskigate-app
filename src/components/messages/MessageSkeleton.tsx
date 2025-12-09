import { Skeleton } from "@/components/ui/skeleton";

export const MessageSkeleton = () => {
  return (
    <div className="space-y-4 p-4 w-full">
      {/* Incoming message */}
      <div className="flex gap-2 max-w-[85%]">
        <Skeleton className="h-8 w-8 rounded-full shrink-0" />
        <div className="space-y-1">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-14 w-48 rounded-2xl rounded-tl-sm" />
        </div>
      </div>
      
      {/* Outgoing message */}
      <div className="flex justify-end">
        <Skeleton className="h-12 w-40 rounded-2xl rounded-tr-sm" />
      </div>
      
      {/* Incoming message */}
      <div className="flex gap-2 max-w-[85%]">
        <Skeleton className="h-8 w-8 rounded-full shrink-0" />
        <div className="space-y-1">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-20 w-56 rounded-2xl rounded-tl-sm" />
        </div>
      </div>
      
      {/* Outgoing message */}
      <div className="flex justify-end">
        <Skeleton className="h-10 w-36 rounded-2xl rounded-tr-sm" />
      </div>
    </div>
  );
};
