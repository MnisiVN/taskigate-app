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

// Wallet page skeleton
export const WalletPageSkeleton = () => (
  <div className="p-4 space-y-4 animate-fade-in">
    {/* Balance card */}
    <div className="bg-gradient-to-br from-primary to-primary/80 rounded-xl p-6 text-white">
      <Skeleton className="h-4 w-24 bg-white/20 mb-2" />
      <Skeleton className="h-8 w-32 bg-white/20 mb-4" />
      <div className="flex gap-3">
        <Skeleton className="h-10 flex-1 rounded-xl bg-white/20" />
        <Skeleton className="h-10 flex-1 rounded-xl bg-white/20" />
      </div>
    </div>
    
    {/* Quick stats */}
    <div className="grid grid-cols-2 gap-3">
      <div className="bg-card rounded-xl border border-border p-4">
        <Skeleton className="h-3 w-20 mb-2" />
        <Skeleton className="h-6 w-24" />
      </div>
      <div className="bg-card rounded-xl border border-border p-4">
        <Skeleton className="h-3 w-20 mb-2" />
        <Skeleton className="h-6 w-24" />
      </div>
    </div>
    
    {/* Transactions */}
    <div>
      <Skeleton className="h-5 w-36 mb-3" />
      <TransactionsListSkeleton count={5} />
    </div>
  </div>
);

// Leaderboard item skeleton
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

// Leaderboard skeleton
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
