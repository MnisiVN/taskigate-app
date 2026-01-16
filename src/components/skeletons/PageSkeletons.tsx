import { Skeleton } from "@/components/ui/skeleton";
import { SidebarNav } from "@/components/layout/SidebarNav";
import { BottomNav } from "@/components/BottomNav";
import { Search, ArrowLeft } from "lucide-react";
import { MyTasksCardListSkeleton } from "@/components/skeletons/TaskCardSkeleton";
import { MessagesHeaderSkeleton, ConversationListSkeleton } from "@/components/skeletons/MessagesSkeleton";
import { ProfileMenuSkeleton } from "@/components/skeletons/ProfileSkeleton";
import { TaskDetailsSkeleton } from "@/components/TaskDetailsSkeleton";
import { BidDetailsSkeleton } from "@/components/BidDetailsSkeleton";

// Re-export DiscoverPageSkeleton from single source of truth
export { DiscoverPageSkeleton } from "@/components/discover/DiscoverSkeleton";

// ==========================================
// MY TASKS PAGE SKELETON
// Matches: src/pages/MyTasks.tsx exactly
// ==========================================
export const MyTasksPageSkeleton = () => (
  <>
    <SidebarNav />
    <div className="min-h-screen bg-background flex flex-col w-full max-w-[100vw] sm:max-w-xl md:max-w-3xl lg:max-w-none mx-auto pb-20 lg:pb-6 lg:pl-64 lg:px-8">
      {/* Header with Search - EXACT match to MyTasks.tsx */}
      <div className="bg-primary-solid px-3 py-3 flex flex-col gap-2.5 border-b border-border sticky top-0 z-20">
        <div className="flex items-center gap-2">
          <div className="flex-1 relative">
            <div className="pl-10 pr-10 h-10 bg-card border border-border rounded-full flex items-center">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-muted-foreground" />
              <span className="text-muted-foreground text-sm">Search tasks...</span>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Filter Badges - skeleton placeholders */}
      <div className="px-[9px] py-3 border-b border-border">
        <div className="flex gap-2 overflow-x-hidden">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-7 w-24 rounded-full flex-shrink-0" />
          ))}
        </div>
      </div>

      {/* Task List - reuses same skeleton as MyTasks page */}
      <div className="px-3 py-4 md:py-6">
        <MyTasksCardListSkeleton count={6} />
      </div>
    </div>
    <BottomNav />
  </>
);

// ==========================================
// MESSAGES PAGE SKELETON
// Matches: src/pages/Messages.tsx exactly
// Reuses shared components from MessagesSkeleton.tsx
// ==========================================
export const MessagesPageFullSkeleton = () => (
  <>
    <SidebarNav />
    <div className="min-h-screen pb-20 lg:pb-0 relative bg-background lg:pl-64">
      <MessagesHeaderSkeleton />
      <ConversationListSkeleton count={6} />
    </div>
    <BottomNav />
  </>
);

// ==========================================
// WALLET PAGE SKELETON
// Matches: src/pages/Wallet.tsx exactly
// ==========================================
export const WalletPageFullSkeleton = () => (
  <>
    <SidebarNav />
    <div className="min-h-screen bg-background flex flex-col pb-20 lg:pb-6 lg:pl-64">
      {/* Mobile Header - matches Wallet.tsx */}
      <div className="bg-primary-solid text-primary-foreground sticky top-0 z-10 lg:hidden">
        <div className="flex items-center gap-2 px-4 py-3">
          <div className="shrink-0 h-9 w-9 flex items-center justify-center">
            <ArrowLeft className="h-5 w-5" />
          </div>
          <h1 className="text-lg font-semibold">Wallet</h1>
        </div>
      </div>

      {/* Desktop Header */}
      <div className="hidden lg:block border-b border-border bg-card px-6 py-4">
        <h1 className="text-2xl font-bold text-foreground">Wallet</h1>
        <p className="text-sm text-muted-foreground mt-1">Manage your funds and transactions</p>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 lg:px-6 lg:py-6">
        <div className="max-w-4xl mx-auto lg:grid lg:grid-cols-2 lg:gap-6 space-y-4 lg:space-y-0">
          {/* Left Column */}
          <div className="space-y-4">
            {/* Balance Card */}
            <div className="p-5 bg-card rounded-xl border border-border">
              <div className="flex items-center gap-3 mb-4">
                <div className="flex-1">
                  <Skeleton className="h-3 w-24 mb-2" />
                  <Skeleton className="h-8 w-32" />
                </div>
                <Skeleton className="h-12 w-12 rounded-xl" />
              </div>
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-card rounded-xl border border-border">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-8 w-8 rounded-xl" />
                  <div className="space-y-1">
                    <Skeleton className="h-4 w-16" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                </div>
              </div>
              <div className="p-3 bg-card rounded-xl border border-border">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-8 w-8 rounded-xl" />
                  <div className="space-y-1">
                    <Skeleton className="h-4 w-16" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Transactions */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-16" />
            </div>
            <div className="bg-card rounded-xl border border-border divide-y divide-border">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="p-4 flex items-center gap-3">
                  <Skeleton className="h-10 w-10 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                  <Skeleton className="h-4 w-16" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
    <BottomNav />
  </>
);

// ==========================================
// NOTIFICATIONS PAGE SKELETON
// Matches: src/pages/Notifications.tsx exactly
// ==========================================
export const NotificationsPageFullSkeleton = () => (
  <>
    <SidebarNav />
    <div className="min-h-screen bg-background flex flex-col pb-20 lg:pb-0 lg:pl-64">
      {/* Header - matches Notifications header exactly */}
      <div className="sticky top-0 z-10 bg-primary-solid text-primary-foreground">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-3">
            <div className="min-w-[44px] min-h-[44px] flex items-center justify-center -ml-2">
              <ArrowLeft className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-semibold">Notifications</h1>
              <Skeleton className="h-3 w-16 mt-1 bg-primary-foreground/20" />
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Skeleton className="h-9 w-24 rounded bg-primary-foreground/20" />
            <Skeleton className="h-9 w-9 rounded bg-primary-foreground/20" />
          </div>
        </div>
      </div>

      {/* Notification items */}
      <div className="flex-1">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="flex items-start gap-3 p-4 border-b border-border">
            <Skeleton className="w-10 h-10 rounded-full flex-shrink-0" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-1/4" />
            </div>
          </div>
        ))}
      </div>
    </div>
    <BottomNav />
  </>
);

// ==========================================
// PROFILE MENU PAGE SKELETON
// Matches: src/pages/Profile.tsx exactly
// Reuses shared skeleton from ProfileSkeleton.tsx
// ==========================================
export const ProfilePageFullSkeleton = ProfileMenuSkeleton;

// ==========================================
// TASK DETAIL PAGE SKELETON
// Reuses skeleton from TaskDetailsSkeleton.tsx
// ==========================================
export const TaskDetailPageFullSkeleton = TaskDetailsSkeleton;

// ==========================================
// BID DETAILS PAGE SKELETON
// Reuses skeleton from BidDetailsSkeleton.tsx
// ==========================================
export const BidDetailsPageFullSkeleton = BidDetailsSkeleton;
