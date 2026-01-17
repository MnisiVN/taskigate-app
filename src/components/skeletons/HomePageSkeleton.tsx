import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";
import { TaskCardSkeleton, TaskCardHorizontalScrollSkeleton } from "./TaskCardSkeleton";
import { SidebarNav } from "@/components/layout/SidebarNav";
import { BottomNav } from "@/components/BottomNav";
import { Bell, Search, User } from "lucide-react";

// Stats card skeleton - matches the stat tiles on home pages
export const StatsCardSkeleton = () => (
  <button className="border border-border rounded-xl bg-card p-3 flex items-center gap-3 text-left w-full">
    <Skeleton className="h-10 w-10 rounded-full flex-shrink-0" />
    <div className="flex-1 min-w-0">
      <Skeleton className="h-3 w-16 mb-1" />
      <Skeleton className="h-5 w-12" />
    </div>
  </button>
);

export const StatsGridSkeleton = () => (
  <div className="grid grid-cols-2 gap-2 lg:gap-3">
    {[1, 2, 3, 4].map((i) => (
      <StatsCardSkeleton key={i} />
    ))}
  </div>
);

// Quick actions skeleton
export const QuickActionsSkeleton = () => (
  <div className="grid grid-cols-2 gap-2">
    {[1, 2, 3, 4].map((i) => (
      <Skeleton key={i} className="h-16 rounded-xl" />
    ))}
  </div>
);

// Attention required skeleton
export const AttentionRequiredSkeleton = () => (
  <Card className="border border-border rounded-xl bg-card p-3">
    <div className="flex items-center justify-between mb-3">
      <Skeleton className="h-5 w-32" />
      <Skeleton className="h-5 w-5 rounded-full" />
    </div>
    <div className="flex flex-col gap-1.5">
      <Skeleton className="h-10 rounded-xl" />
      <Skeleton className="h-10 rounded-xl" />
    </div>
  </Card>
);

// Earnings card skeleton
export const EarningsCardSkeleton = () => (
  <div className="border border-border rounded-xl bg-gradient-to-br from-success/5 to-success/10 p-3">
    <div className="flex items-center justify-between mb-1">
      <Skeleton className="h-3 w-28" />
      <Skeleton className="h-3 w-16" />
    </div>
    <Skeleton className="h-6 w-20" />
    <Skeleton className="h-3 w-32 mt-1" />
  </div>
);

// Wallet balance skeleton
export const WalletBalanceSkeleton = () => (
  <button className="w-full border border-border rounded-xl bg-gradient-to-r from-primary/5 to-success/5 p-4 flex items-center justify-between">
    <div className="flex flex-col text-left">
      <Skeleton className="h-3 w-24 mb-1" />
      <Skeleton className="h-6 w-20" />
    </div>
    <Skeleton className="w-12 h-12 rounded-full" />
  </button>
);

// Section header skeleton
export const SectionHeaderSkeleton = () => (
  <div className="flex items-center justify-between mb-3">
    <Skeleton className="h-5 w-36" />
    <Skeleton className="h-4 w-16" />
  </div>
);

// Task section with cards skeleton
export const TaskSectionSkeleton = ({ cardCount = 3 }: { cardCount?: number }) => (
  <div>
    <SectionHeaderSkeleton />
    <TaskCardHorizontalScrollSkeleton count={cardCount} />
  </div>
);

// Month stats skeleton
export const MonthStatsSkeleton = () => (
  <Card className="border border-border rounded-xl p-3">
    <Skeleton className="h-5 w-36 mb-3" />
    <div className="grid grid-cols-2 gap-2">
      <div className="border border-border rounded-lg bg-card p-2 text-center">
        <Skeleton className="h-5 w-12 mx-auto" />
        <Skeleton className="h-3 w-10 mx-auto mt-1" />
      </div>
      <div className="border border-border rounded-lg bg-card p-2 text-center">
        <Skeleton className="h-5 w-8 mx-auto" />
        <Skeleton className="h-3 w-16 mx-auto mt-1" />
      </div>
    </div>
  </Card>
);

// Tier progress skeleton
export const TierProgressSkeleton = () => (
  <Card className="border border-border rounded-xl p-3">
    <div className="flex items-center justify-between mb-2">
      <div className="flex items-center gap-2">
        <Skeleton className="h-8 w-8 rounded-full" />
        <Skeleton className="h-5 w-20" />
      </div>
      <Skeleton className="h-4 w-16" />
    </div>
    <Skeleton className="h-2 w-full rounded-full" />
    <Skeleton className="h-3 w-40 mt-2" />
  </Card>
);

// Category scroll skeleton
export const CategoryScrollSkeleton = () => (
  <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-2">
    {[1, 2, 3, 4, 5, 6].map((i) => (
      <div key={i} className="flex flex-col items-center gap-1.5 min-w-[60px]">
        <Skeleton className="w-12 h-12 rounded-full" />
        <Skeleton className="h-2 w-10" />
      </div>
    ))}
  </div>
);

// Complete profile card skeleton
export const CompleteProfileSkeleton = () => (
  <Card className="border-2 border-dashed border-primary/30 rounded-xl p-3 bg-primary/5">
    <div className="flex items-center gap-3">
      <Skeleton className="h-10 w-10 rounded-full" />
      <div className="flex-1">
        <Skeleton className="h-4 w-32 mb-1" />
        <Skeleton className="h-3 w-24" />
      </div>
      <Skeleton className="h-8 w-16 rounded-xl" />
    </div>
    <Skeleton className="h-2 w-full rounded-full mt-3" />
  </Card>
);

// ==========================================
// TASKER HOME SKELETON
// Matches: src/pages/TaskerHome.tsx exactly
// ==========================================
export const TaskerHomeSkeleton = () => (
  <>
    <SidebarNav />
    <div className="min-h-screen bg-background flex flex-col lg:pl-64">
      {/* Header - EXACT match to TaskerHome.tsx */}
      <div className="bg-primary-solid px-3 md:px-6 lg:px-8 pb-6 lg:rounded-none rounded-b-xl border-b border-border">
        <div className="max-w-[100vw] sm:max-w-xl md:max-w-3xl lg:max-w-none mx-auto w-full">
          <div className="flex items-center justify-between mb-8 pt-4">
            <div className="flex items-center gap-2.5">
              {/* Profile avatar skeleton */}
              <Skeleton className="w-9 h-9 rounded-full bg-primary-foreground/20" />
              <div className="flex flex-col leading-tight gap-1">
                <Skeleton className="h-4 w-40 bg-primary-foreground/20" />
                <Skeleton className="h-3 w-28 bg-primary-foreground/20" />
              </div>
            </div>
            {/* Bell icon - static */}
            <div className="relative min-w-[44px] min-h-[44px] flex items-center justify-center">
              <Bell className="w-[22px] h-[22px] text-primary-foreground" />
            </div>
          </div>
          
          {/* Search Bar - static appearance */}
          <div className="w-full flex items-center gap-2 bg-card border border-border rounded-full px-3 h-10">
            <Search className="w-[18px] h-[18px] text-muted-foreground" />
            <span className="text-[13px] text-muted-foreground">Search for tasks near you...</span>
          </div>
        </div>
      </div>

      {/* Content matching TaskerHome layout */}
      <div className="flex-1 overflow-y-auto pb-28 px-3 md:px-6 lg:px-8">
        <div className="max-w-[100vw] sm:max-w-xl md:max-w-3xl lg:max-w-none mx-auto w-full space-y-4 pt-4">
          {/* Hero slides */}
          <div className="flex gap-3 overflow-hidden">
            {[1, 2].map(i => (
              <Skeleton key={i} className="h-28 w-[85%] flex-shrink-0 rounded-2xl" />
            ))}
          </div>
          
          {/* Stats grid - 2x2 */}
          <StatsGridSkeleton />
          
          {/* Wallet balance card */}
          <WalletBalanceSkeleton />
          
          {/* Attention Required */}
          <AttentionRequiredSkeleton />
          
          {/* Complete Profile */}
          <CompleteProfileSkeleton />
          
          {/* Earnings Card */}
          <EarningsCardSkeleton />
          
          {/* Task Section */}
          <TaskSectionSkeleton />
          
          {/* Month Stats */}
          <MonthStatsSkeleton />
          
          {/* Tier Progress */}
          <TierProgressSkeleton />
        </div>
      </div>
    </div>
    <BottomNav />
  </>
);

// ==========================================
// CLIENT HOME SKELETON
// Matches: src/pages/ClientHome.tsx exactly
// ==========================================
export const ClientHomeSkeleton = () => (
  <>
    <SidebarNav />
    <div className="min-h-screen bg-background flex flex-col lg:pl-64">
      {/* Header - EXACT match to ClientHome.tsx */}
      <div className="bg-primary-solid px-3 md:px-6 lg:px-8 pb-6 lg:rounded-none rounded-b-xl border-b border-border">
        <div className="max-w-[100vw] sm:max-w-xl md:max-w-3xl lg:max-w-none mx-auto w-full">
          <div className="flex items-center justify-between mb-8 pt-4">
            <div className="flex items-center gap-2.5">
              {/* Profile avatar skeleton */}
              <Skeleton className="w-9 h-9 rounded-full bg-primary-foreground/20" />
              <div className="flex flex-col leading-tight gap-1">
                <Skeleton className="h-4 w-32 bg-primary-foreground/20" />
                <Skeleton className="h-3 w-40 bg-primary-foreground/20" />
              </div>
            </div>
            {/* Bell icon - static */}
            <div className="relative min-w-[44px] min-h-[44px] flex items-center justify-center">
              <Bell className="w-[22px] h-[22px] text-primary-foreground" />
            </div>
          </div>
          
          {/* Search Bar - static appearance */}
          <div className="w-full flex items-center gap-2 bg-card border border-border rounded-full px-3 h-10">
            <Search className="w-[18px] h-[18px] text-muted-foreground" />
            <span className="text-[13px] text-muted-foreground">What do you need help with?</span>
          </div>
        </div>
      </div>

      {/* Content matching ClientHome layout */}
      <div className="flex-1 overflow-y-auto pb-28 px-3 md:px-6 lg:px-8">
        <div className="max-w-[100vw] sm:max-w-xl md:max-w-3xl lg:max-w-none mx-auto w-full space-y-4 pt-4">
          {/* Banner Carousel placeholder */}
          <Skeleton className="h-32 w-full rounded-2xl" />
          
          {/* Quick Actions */}
          <QuickActionsSkeleton />
          
          {/* Active Tasks Section */}
          <TaskSectionSkeleton cardCount={2} />
          
          {/* Wallet Balance */}
          <WalletBalanceSkeleton />
          
          {/* Attention Required */}
          <AttentionRequiredSkeleton />
          
          {/* Month Stats */}
          <MonthStatsSkeleton />
          
          {/* Categories */}
          <div>
            <SectionHeaderSkeleton />
            <CategoryScrollSkeleton />
          </div>
        </div>
      </div>
    </div>
    <BottomNav />
  </>
);
