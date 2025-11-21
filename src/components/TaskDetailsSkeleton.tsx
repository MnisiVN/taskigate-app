import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";

export const TaskDetailsSkeleton = () => {
  return (
    <div className="space-y-2 md:space-y-4 px-[5px] md:px-0 animate-fade-in">
      {/* Back button - Desktop Only */}
      <div className="hidden md:block">
        <Skeleton className="h-10 w-24 rounded-md" />
      </div>
      
      {/* Task Title Card */}
      <Card className="p-4 md:p-6 hover:shadow-card transition-shadow duration-200">
        <div className="space-y-3 md:space-y-4">
          {/* Title and badges */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 space-y-2 md:space-y-3">
              <Skeleton className="h-6 md:h-8 w-[90%] max-w-2xl rounded-md" />
              <div className="flex flex-wrap items-center gap-2">
                <Skeleton className="h-6 w-20 rounded-full" />
                <Skeleton className="h-6 w-24 rounded-full" />
                <Skeleton className="h-6 w-16 rounded-full" />
              </div>
            </div>
            <Skeleton className="h-8 w-8 md:h-10 md:w-10 rounded-full shrink-0" />
          </div>

          {/* Budget, Location, Time - 3 columns */}
          <div className="grid grid-cols-3 gap-3 md:gap-4 pt-2">
            <div className="space-y-1 md:space-y-2">
              <Skeleton className="h-3 w-12 rounded-sm" />
              <Skeleton className="h-5 md:h-6 w-20 rounded-sm" />
            </div>
            <div className="space-y-1 md:space-y-2">
              <Skeleton className="h-3 w-14 rounded-sm" />
              <Skeleton className="h-5 md:h-6 w-24 rounded-sm" />
            </div>
            <div className="space-y-1 md:space-y-2">
              <Skeleton className="h-3 w-16 rounded-sm" />
              <Skeleton className="h-5 md:h-6 w-20 rounded-sm" />
            </div>
          </div>
        </div>
      </Card>

      {/* Description Card */}
      <Card className="p-4 md:p-6">
        <div className="space-y-2 md:space-y-3">
          <Skeleton className="h-5 md:h-6 w-28 rounded-md" />
          <div className="space-y-1.5 md:space-y-2">
            <Skeleton className="h-4 w-full rounded-sm" />
            <Skeleton className="h-4 w-full rounded-sm" />
            <Skeleton className="h-4 w-[85%] rounded-sm" />
            <Skeleton className="h-4 w-[70%] rounded-sm" />
          </div>
        </div>
      </Card>

      {/* Photos Card */}
      <Card className="p-4 md:p-6">
        <div className="space-y-2 md:space-y-3">
          <Skeleton className="h-5 md:h-6 w-20 rounded-md" />
          <div className="grid grid-cols-3 gap-2 md:gap-3">
            <Skeleton className="aspect-square rounded-lg" />
            <Skeleton className="aspect-square rounded-lg" />
            <Skeleton className="aspect-square rounded-lg" />
          </div>
        </div>
      </Card>

      {/* Posted By Card */}
      <Card className="p-4 md:p-6">
        <div className="space-y-3 md:space-y-4">
          <Skeleton className="h-5 md:h-6 w-24 rounded-md" />
          <div className="flex items-center gap-3">
            <Skeleton className="h-12 w-12 md:h-14 md:w-14 rounded-full shrink-0" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-5 w-32 md:w-40 rounded-sm" />
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-4 rounded" />
                <Skeleton className="h-4 w-16 rounded-sm" />
                <Skeleton className="h-1 w-1 rounded-full" />
                <Skeleton className="h-4 w-20 rounded-sm" />
              </div>
            </div>
            <Skeleton className="h-9 md:h-10 w-20 md:w-24 rounded-md" />
          </div>
        </div>
      </Card>

      {/* Bids/Applications Card */}
      <Card className="p-4 md:p-6">
        <div className="space-y-3 md:space-y-4">
          <div className="flex items-center justify-between">
            <Skeleton className="h-6 md:h-7 w-36 rounded-md" />
            <Skeleton className="h-5 w-12 rounded-full" />
          </div>
          
          <Separator />
          
          {/* Bid Items */}
          <div className="space-y-3 md:space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="border border-border rounded-lg p-3 md:p-4 hover:border-primary/20 transition-colors">
                <div className="flex items-start gap-3">
                  <Skeleton className="h-10 w-10 md:h-12 md:w-12 rounded-full shrink-0" />
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <Skeleton className="h-5 w-28 md:w-36 rounded-sm" />
                      <Skeleton className="h-6 w-16 rounded-full" />
                    </div>
                    <div className="space-y-1">
                      <Skeleton className="h-4 w-full rounded-sm" />
                      <Skeleton className="h-4 w-[85%] rounded-sm" />
                    </div>
                    <div className="flex items-center gap-2 flex-wrap pt-1">
                      <Skeleton className="h-4 w-4 rounded" />
                      <Skeleton className="h-4 w-16 rounded-sm" />
                      <Skeleton className="h-1 w-1 rounded-full" />
                      <Skeleton className="h-4 w-20 rounded-sm" />
                    </div>
                    <div className="flex items-center gap-2 pt-2">
                      <Skeleton className="h-9 md:h-10 w-20 md:w-24 rounded-md" />
                      <Skeleton className="h-9 md:h-10 w-24 md:w-28 rounded-md" />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
};
