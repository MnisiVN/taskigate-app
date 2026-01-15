import { Skeleton } from "@/components/ui/skeleton";

// Review card skeleton
export const ReviewCardSkeleton = () => (
  <div className="bg-card rounded-xl border border-border p-4">
    <div className="flex items-start gap-3">
      <Skeleton className="h-10 w-10 rounded-full flex-shrink-0" />
      <div className="flex-1">
        <div className="flex items-center justify-between mb-1">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-3 w-16" />
        </div>
        <div className="flex items-center gap-1 mb-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-4 w-4 rounded" />
          ))}
        </div>
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-3/4 mt-1" />
      </div>
    </div>
  </div>
);

// Reviews list skeleton
export const ReviewsListSkeleton = ({ count = 4 }: { count?: number }) => (
  <div className="space-y-3 animate-fade-in">
    {Array.from({ length: count }).map((_, i) => (
      <ReviewCardSkeleton key={i} />
    ))}
  </div>
);

// Notification item skeleton
export const NotificationItemSkeleton = () => (
  <div className="flex items-start gap-3 p-4 border-b border-border">
    <Skeleton className="h-10 w-10 rounded-full flex-shrink-0" />
    <div className="flex-1 min-w-0">
      <div className="flex items-center justify-between mb-1">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-2 w-2 rounded-full" />
      </div>
      <Skeleton className="h-3 w-full" />
      <Skeleton className="h-3 w-12 mt-2" />
    </div>
  </div>
);

// Notifications list skeleton
export const NotificationsListSkeleton = ({ count = 6 }: { count?: number }) => (
  <div className="animate-fade-in">
    {Array.from({ length: count }).map((_, i) => (
      <NotificationItemSkeleton key={i} />
    ))}
  </div>
);

// Transaction item skeleton
export const TransactionItemSkeleton = () => (
  <div className="flex items-center gap-3 p-4 border-b border-border">
    <Skeleton className="h-10 w-10 rounded-full flex-shrink-0" />
    <div className="flex-1 min-w-0">
      <Skeleton className="h-4 w-36 mb-1" />
      <Skeleton className="h-3 w-20" />
    </div>
    <div className="text-right">
      <Skeleton className="h-4 w-16 mb-1" />
      <Skeleton className="h-3 w-12" />
    </div>
  </div>
);

// Transactions list skeleton
export const TransactionsListSkeleton = ({ count = 8 }: { count?: number }) => (
  <div className="animate-fade-in">
    {Array.from({ length: count }).map((_, i) => (
      <TransactionItemSkeleton key={i} />
    ))}
  </div>
);

// Wallet page skeleton (full page)
export const WalletPageSkeleton = () => (
  <div className="min-h-screen bg-background pb-20 lg:pb-6 lg:pl-64 animate-fade-in flex flex-col">
    {/* Mobile Header skeleton */}
    <div className="bg-primary sticky top-0 z-10 lg:hidden">
      <div className="flex items-center gap-2 px-4 py-3">
        <Skeleton className="h-9 w-9 rounded-lg bg-primary-foreground/20" />
        <Skeleton className="h-5 w-16 bg-primary-foreground/20" />
      </div>
    </div>
    
    {/* Desktop Header skeleton */}
    <div className="hidden lg:block border-b border-border bg-card px-6 py-4">
      <Skeleton className="h-8 w-24 mb-1" />
      <Skeleton className="h-4 w-48" />
    </div>
    
    <div className="flex-1 overflow-y-auto px-4 py-4 lg:px-6 lg:py-6">
      <div className="max-w-4xl mx-auto lg:grid lg:grid-cols-2 lg:gap-6 space-y-4 lg:space-y-0">
        {/* Left Column */}
        <div className="space-y-4">
          {/* Balance card */}
          <div className="bg-card rounded-xl border border-border p-5">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex-1">
                <Skeleton className="h-3 w-28 mb-2" />
                <Skeleton className="h-9 w-36" />
              </div>
              <Skeleton className="h-12 w-12 rounded-xl" />
            </div>
          </div>
          
          {/* Quick actions */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-card rounded-xl border border-border p-3">
              <div className="flex items-center gap-3">
                <Skeleton className="h-8 w-8 rounded-xl" />
                <div>
                  <Skeleton className="h-4 w-20 mb-1" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </div>
            </div>
            <div className="bg-card rounded-xl border border-border p-3">
              <div className="flex items-center gap-3">
                <Skeleton className="h-8 w-8 rounded-xl" />
                <div>
                  <Skeleton className="h-4 w-20 mb-1" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </div>
            </div>
          </div>
        </div>
        
        {/* Right Column - Transactions */}
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-4 w-16" />
          </div>
          <div className="bg-card rounded-xl border border-border overflow-hidden divide-y divide-border">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="p-4 flex items-center gap-3">
                <Skeleton className="h-10 w-10 rounded-xl" />
                <div className="flex-1 min-w-0">
                  <Skeleton className="h-4 w-32 mb-1" />
                  <Skeleton className="h-3 w-24" />
                </div>
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  </div>
);

// Transactions page skeleton (full page)
export const TransactionsPageSkeleton = () => (
  <div className="min-h-screen bg-background pb-20 lg:pb-6 lg:pl-64 animate-fade-in">
    {/* Mobile Header skeleton */}
    <div className="bg-primary sticky top-0 z-10 lg:hidden">
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-9 rounded-lg bg-primary-foreground/20" />
          <Skeleton className="h-5 w-28 bg-primary-foreground/20" />
        </div>
        <Skeleton className="h-9 w-32 rounded-lg bg-primary-foreground/20" />
      </div>
    </div>
    
    {/* Desktop Header skeleton */}
    <div className="hidden lg:flex items-center justify-between border-b border-border bg-card px-6 py-4">
      <div>
        <Skeleton className="h-8 w-32 mb-1" />
        <Skeleton className="h-4 w-48" />
      </div>
      <Skeleton className="h-10 w-40 rounded-xl" />
    </div>
    
    <div className="px-4 py-4 lg:px-6 lg:py-6">
      <div className="max-w-4xl mx-auto space-y-2 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
        {[...Array(10)].map((_, i) => (
          <div key={i} className="bg-card rounded-xl border border-border p-3">
            <div className="flex items-center gap-3">
              <Skeleton className="h-9 w-9 rounded-full" />
              <div className="flex-1 min-w-0">
                <Skeleton className="h-4 w-28 mb-1" />
                <Skeleton className="h-3 w-36" />
              </div>
              <Skeleton className="h-4 w-20" />
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

// Notifications page skeleton (full page)
export const NotificationsPageSkeleton = () => (
  <div className="min-h-screen bg-background pb-20 lg:pb-6 lg:pl-64 animate-fade-in">
    {/* Header skeleton */}
    <div className="bg-background border-b border-border p-4 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-10 rounded-full" />
        <div>
          <Skeleton className="h-5 w-28 mb-1" />
          <Skeleton className="h-3 w-16" />
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Skeleton className="h-9 w-28 rounded-xl" />
        <Skeleton className="h-9 w-9 rounded-xl" />
      </div>
    </div>
    
    <div>
      {[...Array(8)].map((_, i) => (
        <div key={i} className="flex items-start gap-3 p-4 border-b border-border">
          <Skeleton className="h-10 w-10 rounded-full flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-1">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-2 w-2 rounded-full" />
            </div>
            <Skeleton className="h-3 w-full mb-1" />
            <Skeleton className="h-3 w-3/4 mb-2" />
            <Skeleton className="h-3 w-16" />
          </div>
        </div>
      ))}
    </div>
  </div>
);

// Calendar page skeleton (full page)
export const CalendarPageSkeleton = () => (
  <div className="min-h-screen bg-background pb-20 lg:pb-6 lg:pl-64 animate-fade-in">
    {/* Header skeleton */}
    <div className="bg-card border-b border-border px-6 py-4">
      <Skeleton className="h-8 w-24 mb-1" />
      <Skeleton className="h-4 w-56" />
    </div>
    
    <div className="px-4 py-6 lg:px-6 lg:py-6">
      <div className="max-w-4xl mx-auto">
        <div className="bg-card rounded-xl border border-border p-6">
          {/* Calendar header */}
          <div className="flex items-center justify-between mb-6">
            <Skeleton className="h-6 w-32" />
            <div className="flex gap-2">
              <Skeleton className="h-9 w-9 rounded-xl" />
              <Skeleton className="h-9 w-9 rounded-xl" />
            </div>
          </div>
          
          {/* Calendar weekdays */}
          <div className="grid grid-cols-7 gap-2 mb-4">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((_, i) => (
              <Skeleton key={i} className="h-8 w-full rounded" />
            ))}
          </div>
          
          {/* Calendar days */}
          <div className="grid grid-cols-7 gap-2">
            {[...Array(35)].map((_, i) => (
              <Skeleton key={i} className="h-10 w-full rounded-lg" />
            ))}
          </div>
        </div>
        
        {/* Upcoming events */}
        <div className="mt-6">
          <Skeleton className="h-5 w-36 mb-3" />
          <div className="space-y-2">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-card rounded-xl border border-border p-4 flex items-center gap-3">
                <Skeleton className="h-12 w-12 rounded-xl" />
                <div className="flex-1">
                  <Skeleton className="h-4 w-40 mb-1" />
                  <Skeleton className="h-3 w-24" />
                </div>
                <Skeleton className="h-8 w-20 rounded-xl" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  </div>
);

// Leaderboard skeleton (full page)
export const LeaderboardPageSkeleton = () => (
  <div className="min-h-screen bg-background pb-20 lg:pb-6 lg:pl-64 animate-fade-in">
    {/* Header */}
    <div className="bg-primary px-3 py-4 rounded-b-xl">
      <div className="flex items-center gap-3 mb-4">
        <Skeleton className="h-9 w-9 rounded-full bg-white/20" />
        <Skeleton className="h-7 w-32 bg-white/20" />
      </div>
      <div className="flex gap-1.5">
        {[1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} className="h-8 w-20 rounded-full bg-white/20" />
        ))}
      </div>
    </div>
    
    {/* Podium */}
    <div className="px-3 py-4">
      <div className="flex items-end justify-center gap-3">
        <div className="flex flex-col items-center">
          <Skeleton className="h-16 w-16 rounded-full mb-2" />
          <Skeleton className="h-3 w-16 mb-1" />
          <Skeleton className="h-20 w-16 rounded-t-lg" />
        </div>
        <div className="flex flex-col items-center -mb-4">
          <Skeleton className="h-20 w-20 rounded-full mb-2" />
          <Skeleton className="h-3 w-20 mb-1" />
          <Skeleton className="h-28 w-20 rounded-t-lg" />
        </div>
        <div className="flex flex-col items-center">
          <Skeleton className="h-16 w-16 rounded-full mb-2" />
          <Skeleton className="h-3 w-16 mb-1" />
          <Skeleton className="h-16 w-16 rounded-t-lg" />
        </div>
      </div>
    </div>
    
    {/* Rankings list */}
    <div className="px-3 py-3">
      <Skeleton className="h-4 w-28 mb-3" />
      <div className="space-y-2">
        {[...Array(8)].map((_, i) => (
          <div key={i} className="flex items-center gap-3 p-3 border border-border rounded-xl bg-card">
            <Skeleton className="h-8 w-8 rounded-full" />
            <Skeleton className="h-10 w-10 rounded-full" />
            <div className="flex-1">
              <Skeleton className="h-4 w-24 mb-1" />
              <Skeleton className="h-3 w-32" />
            </div>
            <Skeleton className="h-5 w-16" />
          </div>
        ))}
      </div>
    </div>
  </div>
);

// My Reviews page skeleton (full page)
export const MyReviewsPageSkeleton = () => (
  <div className="min-h-screen bg-background pb-20 lg:pb-6 lg:pl-64 animate-fade-in">
    {/* Header */}
    <div className="bg-card border-b border-border px-6 py-4">
      <Skeleton className="h-8 w-28 mb-1" />
      <Skeleton className="h-4 w-56" />
    </div>
    
    <div className="px-4 py-6 lg:px-6 lg:py-6">
      <div className="max-w-4xl mx-auto">
        {/* Summary card */}
        <div className="bg-card rounded-xl border border-border p-4 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <Skeleton className="h-3 w-24 mb-2" />
              <div className="flex items-center gap-2">
                <Skeleton className="h-6 w-6 rounded" />
                <Skeleton className="h-8 w-12" />
                <Skeleton className="h-4 w-10" />
              </div>
            </div>
            <div className="text-right">
              <Skeleton className="h-3 w-24 mb-2" />
              <Skeleton className="h-8 w-12 ml-auto" />
            </div>
          </div>
        </div>
        
        {/* Reviews list */}
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="bg-card rounded-xl border border-border p-4">
              <div className="flex items-start gap-3">
                <Skeleton className="h-10 w-10 rounded-full flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                  <div className="flex gap-0.5 mb-1">
                    {[1, 2, 3, 4, 5].map(s => (
                      <Skeleton key={s} className="h-3.5 w-3.5 rounded" />
                    ))}
                  </div>
                  <Skeleton className="h-3 w-40 mb-2" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4 mt-1" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  </div>
);

// Favorites page skeleton (full page)
export const FavoritesPageSkeleton = () => (
  <div className="min-h-screen bg-background pb-20 lg:pb-6 lg:pl-64 animate-fade-in">
    {/* Header */}
    <div className="bg-card border-b border-border px-6 py-4">
      <Skeleton className="h-8 w-24 mb-1" />
      <Skeleton className="h-4 w-48" />
    </div>
    
    <div className="px-4 py-6 lg:px-6 lg:py-6">
      <div className="max-w-4xl mx-auto">
        {/* Tabs */}
        <div className="flex gap-2 mb-4">
          <Skeleton className="h-9 w-24 rounded-xl" />
          <Skeleton className="h-9 w-24 rounded-xl" />
        </div>
        
        {/* Grid of favorite items */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-card rounded-xl border border-border p-4">
              <div className="flex items-center gap-3 mb-3">
                <Skeleton className="h-12 w-12 rounded-full" />
                <div className="flex-1">
                  <Skeleton className="h-4 w-28 mb-1" />
                  <Skeleton className="h-3 w-20" />
                </div>
                <Skeleton className="h-8 w-8 rounded-full" />
              </div>
              <div className="flex items-center gap-2 mb-2">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-3 w-20" />
              </div>
              <Skeleton className="h-9 w-full rounded-xl" />
            </div>
          ))}
        </div>
      </div>
    </div>
  </div>
);

// Disputes page skeleton (full page)
export const DisputesPageSkeleton = () => (
  <div className="min-h-screen bg-background pb-20 lg:pb-6 lg:pl-64 animate-fade-in">
    {/* Header */}
    <div className="bg-card border-b border-border px-6 py-4">
      <Skeleton className="h-8 w-24 mb-1" />
      <Skeleton className="h-4 w-56" />
    </div>
    
    <div className="px-4 py-6 lg:px-6 lg:py-6">
      <div className="max-w-4xl mx-auto">
        {/* Tabs/filters */}
        <div className="flex gap-2 mb-4">
          <Skeleton className="h-9 w-20 rounded-xl" />
          <Skeleton className="h-9 w-24 rounded-xl" />
        </div>
        
        {/* Disputes list */}
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-card rounded-xl border border-border p-4">
              <div className="flex items-start gap-3">
                <Skeleton className="h-10 w-10 rounded-xl flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-5 w-16 rounded-full" />
                  </div>
                  <Skeleton className="h-3 w-full mb-1" />
                  <Skeleton className="h-3 w-3/4 mb-2" />
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-3 w-24" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  </div>
);

// Leaderboard item skeleton (existing, keeping for backwards compatibility)
export const LeaderboardItemSkeleton = () => (
  <div className="flex items-center gap-3 p-3 bg-card rounded-xl border border-border">
    <Skeleton className="h-8 w-8 rounded-full" />
    <Skeleton className="h-10 w-10 rounded-full" />
    <div className="flex-1">
      <Skeleton className="h-4 w-28 mb-1" />
      <Skeleton className="h-3 w-20" />
    </div>
    <Skeleton className="h-5 w-20" />
  </div>
);

// Leaderboard skeleton (existing, keeping for backwards compatibility)
export const LeaderboardSkeleton = () => (
  <div className="p-4 space-y-4 animate-fade-in">
    {/* Podium */}
    <div className="flex items-end justify-center gap-2 py-6">
      <div className="flex flex-col items-center">
        <Skeleton className="h-14 w-14 rounded-full mb-2" />
        <Skeleton className="h-3 w-16 mb-1" />
        <Skeleton className="h-16 w-20 rounded-t-lg" />
      </div>
      <div className="flex flex-col items-center">
        <Skeleton className="h-16 w-16 rounded-full mb-2" />
        <Skeleton className="h-3 w-16 mb-1" />
        <Skeleton className="h-24 w-20 rounded-t-lg" />
      </div>
      <div className="flex flex-col items-center">
        <Skeleton className="h-12 w-12 rounded-full mb-2" />
        <Skeleton className="h-3 w-16 mb-1" />
        <Skeleton className="h-12 w-20 rounded-t-lg" />
      </div>
    </div>
    
    {/* List */}
    <div className="space-y-2">
      {[1, 2, 3, 4, 5].map((i) => (
        <LeaderboardItemSkeleton key={i} />
      ))}
    </div>
  </div>
);

// Form skeleton
export const FormSkeleton = () => (
  <div className="space-y-4 p-4 animate-fade-in">
    <div>
      <Skeleton className="h-4 w-20 mb-2" />
      <Skeleton className="h-10 w-full rounded-xl" />
    </div>
    <div>
      <Skeleton className="h-4 w-24 mb-2" />
      <Skeleton className="h-10 w-full rounded-xl" />
    </div>
    <div>
      <Skeleton className="h-4 w-28 mb-2" />
      <Skeleton className="h-24 w-full rounded-xl" />
    </div>
    <Skeleton className="h-12 w-full rounded-xl" />
  </div>
);

// Category card skeleton
export const CategoryCardSkeleton = () => (
  <div className="flex flex-col items-center gap-2">
    <Skeleton className="h-14 w-14 rounded-full" />
    <Skeleton className="h-3 w-12" />
  </div>
);

// Categories grid skeleton
export const CategoriesGridSkeleton = () => (
  <div className="grid grid-cols-4 gap-4 p-4 animate-fade-in">
    {Array.from({ length: 12 }).map((_, i) => (
      <CategoryCardSkeleton key={i} />
    ))}
  </div>
);

// Payments page skeleton (full page)
export const PaymentsPageSkeleton = () => (
  <div className="min-h-screen bg-background animate-fade-in flex flex-col pb-6">
    {/* Mobile Header skeleton */}
    <div className="bg-primary sticky top-0 z-10">
      <div className="flex items-center gap-2 px-4 py-3">
        <Skeleton className="h-9 w-9 rounded-lg bg-primary-foreground/20" />
        <Skeleton className="h-5 w-20 bg-primary-foreground/20" />
      </div>
    </div>

    <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
      {/* Balance Card */}
      <div className="bg-card rounded-xl border border-border p-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="flex-1">
            <Skeleton className="h-3 w-28 mb-2" />
            <Skeleton className="h-9 w-36" />
          </div>
          <Skeleton className="h-12 w-12 rounded-xl" />
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-card rounded-xl border border-border p-3">
          <div className="flex items-center gap-3">
            <Skeleton className="h-8 w-8 rounded-xl" />
            <div>
              <Skeleton className="h-4 w-20 mb-1" />
              <Skeleton className="h-3 w-24" />
            </div>
          </div>
        </div>
        <div className="bg-card rounded-xl border border-border p-3">
          <div className="flex items-center gap-3">
            <Skeleton className="h-8 w-8 rounded-xl" />
            <div>
              <Skeleton className="h-4 w-20 mb-1" />
              <Skeleton className="h-3 w-24" />
            </div>
          </div>
        </div>
      </div>

      {/* Transactions Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-4 w-16" />
        </div>
        <div className="bg-card rounded-xl border border-border overflow-hidden divide-y divide-border">
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="p-4 flex items-center gap-3">
              <Skeleton className="h-10 w-10 rounded-xl" />
              <div className="flex-1 min-w-0">
                <Skeleton className="h-4 w-32 mb-1" />
                <Skeleton className="h-3 w-24" />
              </div>
              <Skeleton className="h-4 w-16" />
            </div>
          ))}
        </div>
      </div>
    </div>
  </div>
);
