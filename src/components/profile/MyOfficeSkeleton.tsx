import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { MetricCardsScrollSkeleton } from "@/components/dashboard/MetricCardSkeleton";
import { QuickActionSkeleton, TaskListSkeleton } from "@/components/dashboard/DashboardCardSkeleton";

export const MyOfficeOverviewSkeleton = () => {
  return (
    <div className="min-h-screen pb-20 lg:pb-6 lg:pl-64 space-y-4 px-[9px] md:px-4 py-4">
      {/* Dashboard Header - Desktop Only */}
      <div className="mb-4 hidden md:block">
        <Skeleton className="h-7 w-40 mb-2" />
        <Skeleton className="h-4 w-64" />
      </div>

      {/* Metrics Dashboard Skeleton */}
      <MetricCardsScrollSkeleton />

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-4">
          {/* Wallet Overview Skeleton */}
          <Card className="p-4">
            <Skeleton className="h-5 w-28 mb-4" />
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <Skeleton className="h-3 w-20 mb-2" />
                <Skeleton className="h-6 w-28" />
              </div>
              <div>
                <Skeleton className="h-3 w-20 mb-2" />
                <Skeleton className="h-6 w-28" />
              </div>
            </div>
            <div className="flex gap-2">
              <Skeleton className="h-9 flex-1 rounded-xl" />
              <Skeleton className="h-9 flex-1 rounded-xl" />
            </div>
          </Card>

          {/* Quick Actions Skeleton */}
          <Card className="p-4">
            <Skeleton className="h-5 w-28 mb-3" />
            <div className="grid grid-cols-3 gap-2">
              <QuickActionSkeleton />
              <QuickActionSkeleton />
              <QuickActionSkeleton />
            </div>
          </Card>

          {/* Recent Tasks Skeleton */}
          <TaskListSkeleton />
        </div>

        {/* Right Column */}
        <div className="space-y-4">
          {/* Tier Progress Skeleton */}
          <Card className="p-4">
            <div className="flex items-center gap-3 mb-3">
              <Skeleton className="h-10 w-10 rounded-full" />
              <div className="flex-1">
                <Skeleton className="h-4 w-20 mb-1" />
                <Skeleton className="h-3 w-28" />
              </div>
            </div>
            <Skeleton className="h-2 w-full rounded-full mb-2" />
            <Skeleton className="h-3 w-36" />
          </Card>

          {/* Activity Feed Skeleton */}
          <Card className="p-4">
            <Skeleton className="h-5 w-28 mb-3" />
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex gap-3">
                  <Skeleton className="h-8 w-8 rounded-full shrink-0" />
                  <div className="flex-1">
                    <Skeleton className="h-4 w-full mb-1" />
                    <Skeleton className="h-3 w-16" />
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
        <Card key={i} className="p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 flex-1">
              <Skeleton className="h-10 w-10 rounded-full" />
              <div className="space-y-1.5 flex-1">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-24" />
              </div>
            </div>
            <Skeleton className="h-5 w-16" />
          </div>
        </Card>
      ))}
    </div>
  );
};

export const ProfileTabSkeleton = () => {
  return (
    <div className="space-y-4 px-[9px] md:px-0">
      {/* Avatar Section */}
      <Card className="p-4">
        <div className="flex items-center gap-4">
          <Skeleton className="h-16 w-16 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-4 w-24" />
          </div>
          <Skeleton className="h-9 w-24 rounded-xl" />
        </div>
      </Card>

      {/* Profile Form */}
      <Card className="p-4">
        <Skeleton className="h-5 w-32 mb-4" />
        <div className="space-y-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="space-y-1.5">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-10 w-full rounded-xl" />
            </div>
          ))}
          <Skeleton className="h-10 w-full mt-4 rounded-xl" />
        </div>
      </Card>
    </div>
  );
};

export const ReviewsSkeleton = () => {
  return (
    <div className="space-y-4 px-[9px] md:px-0">
      <Card className="p-4">
        <div className="flex items-center justify-between mb-3">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="h-6 w-20" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="text-center space-y-1.5">
              <Skeleton className="h-7 w-14 mx-auto" />
              <Skeleton className="h-3 w-16 mx-auto" />
            </div>
          ))}
        </div>
      </Card>

      {[1, 2, 3].map((i) => (
        <Card key={i} className="p-3">
          <div className="flex items-start gap-3">
            <Skeleton className="h-10 w-10 rounded-full" />
            <div className="flex-1 space-y-2">
              <div className="flex items-center justify-between">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-3 w-12" />
              </div>
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
};
