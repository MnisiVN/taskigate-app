import { Skeleton } from "@/components/ui/skeleton";
import { SidebarNav } from "@/components/layout/SidebarNav";
import { BottomNav } from "@/components/BottomNav";
import { Search, ArrowLeft, SlidersHorizontal } from "lucide-react";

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

      {/* Quick Filter Badges - matches MyTasks tabs exactly */}
      <div className="px-[9px] py-3 border-b border-border">
        <div className="flex gap-2 overflow-x-hidden">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-7 w-24 bg-muted animate-pulse rounded-full flex-shrink-0" />
          ))}
        </div>
      </div>

      {/* Task List - matches actual MyTasks card layout exactly */}
      <div className="px-[9px] py-4 lg:grid lg:grid-cols-3 xl:grid-cols-4 lg:gap-4 space-y-3 lg:space-y-0">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="bg-card rounded-xl border border-border p-3 space-y-2">
            {/* Row 1: Title + Badge */}
            <div className="flex items-start justify-between gap-2">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-5 w-12 rounded-md flex-shrink-0" />
            </div>
            
            {/* Row 2: Subcategory + Budget */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Skeleton className="h-4 w-4" />
                <Skeleton className="h-4 w-40" />
              </div>
              <Skeleton className="h-4 w-28 flex-shrink-0" />
            </div>
            
            {/* Row 3: Time ago + Status badge */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Skeleton className="h-3 w-3" />
                <Skeleton className="h-3 w-24" />
              </div>
              <Skeleton className="h-6 w-16 rounded-full" />
            </div>
            
            {/* Row 4: Date */}
            <div className="flex items-center gap-1.5">
              <Skeleton className="h-3 w-3" />
              <Skeleton className="h-3 w-20" />
            </div>
            
            {/* Row 5: Location + Avatar */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Skeleton className="h-3 w-3" />
                <Skeleton className="h-3 w-44" />
              </div>
              <Skeleton className="h-7 w-7 rounded-full flex-shrink-0" />
            </div>
          </div>
        ))}
      </div>
    </div>
    <BottomNav />
  </>
);

// ==========================================
// DISCOVER PAGE SKELETON
// Matches: src/pages/Discover.tsx exactly
// ==========================================

// Task card skeleton matching the actual Discover page card layout (horizontal)
const DiscoverTaskCardSkeleton = () => (
  <div className="bg-card rounded-xl border border-border overflow-hidden">
    <div className="flex h-24">
      {/* Image skeleton - left side */}
      <Skeleton className="w-20 h-full rounded-l-xl flex-shrink-0" />
      
      {/* Content - right side */}
      <div className="flex-1 flex flex-col justify-between p-2.5 pr-0 min-w-0">
        {/* Title row with budget */}
        <div className="flex items-start justify-between gap-2 pr-2.5">
          <Skeleton className="h-4 w-3/5" />
          <Skeleton className="h-4 w-20 flex-shrink-0" />
        </div>
        
        {/* Time & date type */}
        <div className="flex items-center gap-2">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-3 w-14" />
        </div>
        
        {/* Location & status badge row */}
        <div className="flex items-center justify-between pr-2.5">
          <Skeleton className="h-3 w-40" />
          <Skeleton className="h-5 w-12 rounded-full" />
        </div>
      </div>
    </div>
  </div>
);

export const DiscoverPageSkeleton = () => (
  <>
    <SidebarNav />
    <div className="min-h-screen bg-background pb-20 lg:pb-6 lg:pl-64">
      {/* Header - EXACT match to Discover.tsx */}
      <div className="bg-primary-solid px-3 py-3 border-b border-border sticky top-0 z-10">
        <div className="flex items-center gap-2">
          <div className="flex-1 relative">
            <div className="pl-10 pr-10 h-10 bg-card border border-border rounded-full flex items-center">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-muted-foreground" />
              <span className="text-muted-foreground text-sm">Search tasks, services, locations...</span>
            </div>
          </div>
          {/* Filter button - static */}
          <div className="relative min-w-[44px] h-10 flex items-center justify-center rounded-full bg-card border border-border">
            <SlidersHorizontal className="w-5 h-5 text-muted-foreground" />
          </div>
        </div>
      </div>

      {/* Quick filter chips - SKELETON placeholders */}
      <div className="px-3 py-2 border-b border-border">
        <div className="flex gap-2 overflow-x-hidden">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-8 w-20 rounded-full flex-shrink-0" />
          ))}
        </div>
      </div>

      {/* Task list - horizontal card layout matching screenshot */}
      <div className="px-[9px] py-4 space-y-2 lg:grid lg:grid-cols-3 xl:grid-cols-4 lg:gap-4 lg:space-y-0">
        {[...Array(6)].map((_, i) => (
          <DiscoverTaskCardSkeleton key={i} />
        ))}
      </div>
    </div>
    <BottomNav />
  </>
);

// ==========================================
// MESSAGES PAGE SKELETON
// Matches: src/pages/Messages.tsx exactly
// ==========================================
export const MessagesPageFullSkeleton = () => (
  <>
    <SidebarNav />
    <div className="min-h-screen pb-20 lg:pb-0 relative bg-background lg:pl-64">
      {/* Header - EXACT match to MessagesHeader in Messages.tsx */}
      <div className="bg-primary-solid px-4 py-3 flex items-center justify-between border-b border-border/50 shrink-0">
        <div className="flex items-center gap-3">
          <div>
            <div className="text-lg font-bold text-primary-foreground">Messages</div>
            <Skeleton className="h-3 w-28 mt-1 bg-primary-foreground/20" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          {/* All/Unread filter button skeleton */}
          <Skeleton className="h-7 w-12 rounded-full bg-primary-foreground/20" />
          {/* Search icon - static */}
          <div className="p-2 rounded-xl bg-background/10 backdrop-blur-sm border border-background/20">
            <Search className="w-5 h-5 text-primary-foreground" />
          </div>
        </div>
      </div>

      {/* Conversation list - matches ConversationListContent */}
      <div className="px-4 pt-4 space-y-2 pb-4">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="w-full flex gap-3 p-3 rounded-2xl border border-border bg-card">
            <Skeleton className="h-12 w-12 rounded-full flex-shrink-0" />
            <div className="flex-1 min-w-0 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-16" />
              </div>
              <Skeleton className="h-3 w-3/4" />
              <Skeleton className="h-3 w-full" />
            </div>
          </div>
        ))}
      </div>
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
// ==========================================
export const ProfilePageFullSkeleton = () => (
  <>
    <SidebarNav />
    <div className="min-h-screen bg-background pb-20 lg:pb-6 lg:pl-64">
      <div className="max-w-2xl lg:max-w-4xl mx-auto px-4 py-6">
        {/* User Profile Card */}
        <div className="p-6 mb-2 bg-card rounded-xl border border-border relative">
          <div className="absolute top-3 right-3">
            <Skeleton className="h-9 w-9 rounded-lg" />
          </div>
          <div className="flex items-center gap-4">
            <Skeleton className="h-16 w-16 rounded-full" />
            <div className="flex-1 min-w-0 space-y-2">
              <Skeleton className="h-6 w-40" />
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-4 w-28" />
            </div>
          </div>
          
          <div className="my-4 h-px bg-border" />
          
          {/* Stats */}
          <div className="flex items-center justify-around text-center">
            <div className="flex-1 space-y-1">
              <Skeleton className="h-8 w-16 mx-auto" />
              <Skeleton className="h-3 w-12 mx-auto" />
            </div>
            <div className="h-12 w-px bg-border" />
            <div className="flex-1 space-y-1">
              <Skeleton className="h-8 w-8 mx-auto" />
              <Skeleton className="h-3 w-16 mx-auto" />
            </div>
            <div className="h-12 w-px bg-border" />
            <div className="flex-1 space-y-1">
              <Skeleton className="h-8 w-8 mx-auto" />
              <Skeleton className="h-3 w-12 mx-auto" />
            </div>
          </div>
        </div>

        {/* Menu Sections */}
        {[...Array(4)].map((_, sectionIndex) => (
          <div key={sectionIndex} className="mb-2">
            <Skeleton className="h-4 w-24 mb-3 mx-1" />
            <div className="bg-card rounded-xl border border-border divide-y divide-border">
              {[...Array(sectionIndex === 0 ? 3 : 2)].map((_, i) => (
                <div key={i} className="flex items-center gap-4 p-4">
                  <Skeleton className="h-10 w-10 rounded-xl" />
                  <div className="flex-1 space-y-1">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-40" />
                  </div>
                  <Skeleton className="h-5 w-5" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
    <BottomNav />
  </>
);
