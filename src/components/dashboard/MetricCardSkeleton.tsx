import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export const MetricCardSkeleton = () => {
  return (
    <Card className="p-4 min-w-[140px]">
      <div className="flex items-center gap-2 mb-2">
        <Skeleton className="h-8 w-8 rounded-full" />
        <Skeleton className="h-3 w-16" />
      </div>
      <Skeleton className="h-6 w-20" />
    </Card>
  );
};

export const MetricCardsScrollSkeleton = () => {
  return (
    <div className="flex gap-3 overflow-x-auto pb-2 -mx-[9px] px-[9px]">
      {[1, 2, 3, 4].map((i) => (
        <MetricCardSkeleton key={i} />
      ))}
    </div>
  );
};
