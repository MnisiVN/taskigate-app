import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { MetricCardsScrollSkeleton } from "@/components/dashboard/MetricCardSkeleton";
import { QuickActionSkeleton, TaskListSkeleton } from "@/components/dashboard/DashboardCardSkeleton";

export const MyOfficeOverviewSkeleton = () => {
  return (
    <div className="space-y-2 md:space-y-8 px-[9px] md:px-0">
      {/* Dashboard Header - Desktop Only */}
      <div className="mb-6 md:mb-8 hidden md:block">
        <Skeleton className="h-8 w-48 mb-2" />
        <Skeleton className="h-4 w-72" />
      </div>

      {/* Metrics Dashboard Skeleton */}
      <MetricCardsScrollSkeleton />

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-6 md:space-y-8">
          {/* Wallet Overview Skeleton */}
          <Card className="p-4 md:p-6">
            <Skeleton className="h-6 md:h-7 w-32 mb-4 md:mb-6" />
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div>
                <Skeleton className="h-3 md:h-4 w-24 mb-2" />
                <Skeleton className="h-7 md:h-8 w-32" />
              </div>
              <div>
                <Skeleton className="h-3 md:h-4 w-24 mb-2" />
                <Skeleton className="h-7 md:h-8 w-32" />
              </div>
            </div>
            <div className="flex gap-3">
              <Skeleton className="h-10 flex-1" />
              <Skeleton className="h-10 flex-1" />
            </div>
          </Card>

          {/* Quick Actions Skeleton */}
          <Card className="p-4 md:p-6">
            <Skeleton className="h-6 md:h-7 w-32 mb-3 md:mb-4" />
            <div className="grid grid-cols-3 gap-2 md:gap-4">
              <QuickActionSkeleton />
              <QuickActionSkeleton />
              <QuickActionSkeleton />
            </div>
          </Card>

          {/* Recent Tasks Skeleton */}
          <TaskListSkeleton />
        </div>

        {/* Right Column */}
        <div className="space-y-6 md:space-y-8">
          {/* Tier Progress Skeleton */}
          <Card className="p-4 md:p-6">
            <div className="flex items-center gap-3 mb-4">
              <Skeleton className="h-10 w-10 md:h-12 md:w-12 rounded-full" />
              <div className="flex-1">
                <Skeleton className="h-5 w-24 mb-1" />
                <Skeleton className="h-3 w-32" />
              </div>
            </div>
            <Skeleton className="h-2 w-full rounded-full mb-2" />
            <Skeleton className="h-3 w-40" />
          </Card>

          {/* Activity Feed Skeleton */}
          <Card className="p-4 md:p-6">
            <Skeleton className="h-6 w-32 mb-4" />
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex gap-3">
                  <Skeleton className="h-8 w-8 rounded-full shrink-0" />
                  <div className="flex-1">
                    <Skeleton className="h-4 w-full mb-1" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export const TransactionsSkeleton = () => {
  return (
    <div className="space-y-2 px-[9px] md:px-0">
      {[1, 2, 3, 4, 5].map((i) => (
        <Card key={i} className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 flex-1">
              <Skeleton className="h-10 w-10 rounded-full" />
              <div className="space-y-2 flex-1">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-4 w-32" />
              </div>
            </div>
            <Skeleton className="h-6 w-20" />
          </div>
        </Card>
      ))}
    </div>
  );
};

export const ProfileTabSkeleton = () => {
  return (
    <div className="space-y-2 px-[9px] md:px-0">
      {/* Avatar Section */}
      <Card className="p-6">
        <div className="flex flex-col items-center gap-4">
          <Skeleton className="h-24 w-24 rounded-full" />
          <div className="text-center space-y-2">
            <Skeleton className="h-6 w-32 mx-auto" />
            <Skeleton className="h-4 w-48 mx-auto" />
          </div>
          <Skeleton className="h-9 w-32" />
        </div>
      </Card>

      {/* Profile Form */}
      <Card className="p-6">
        <Skeleton className="h-6 w-40 mb-6" />
        <div className="space-y-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-10 w-full" />
            </div>
          ))}
          <Skeleton className="h-10 w-full mt-6" />
        </div>
      </Card>
    </div>
  );
};

export const ReviewsSkeleton = () => {
  return (
    <div className="space-y-2 px-[9px] md:px-0">
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-8 w-24" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="text-center space-y-2">
              <Skeleton className="h-8 w-16 mx-auto" />
              <Skeleton className="h-4 w-20 mx-auto" />
            </div>
          ))}
        </div>
      </Card>

      {[1, 2, 3].map((i) => (
        <Card key={i} className="p-4">
          <div className="flex items-start gap-3">
            <Skeleton className="h-10 w-10 rounded-full" />
            <div className="flex-1 space-y-2">
              <div className="flex items-center justify-between">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-4 w-16" />
              </div>
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
};
