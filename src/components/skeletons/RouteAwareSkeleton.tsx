import { useLocation } from 'react-router-dom';
import { SidebarNav } from '@/components/layout/SidebarNav';
import { BottomNav } from '@/components/BottomNav';
import { ClientHomeSkeleton, TaskerHomeSkeleton } from './HomePageSkeleton';
import { TaskDetailSkeleton } from './TaskDetailSkeleton';
import { MessagesPageSkeleton } from './MessagesSkeleton';
import { ProfileMenuSkeleton, TaskerProfileSkeleton } from './ProfileSkeleton';
import { 
  WalletPageSkeleton, 
  TransactionsPageSkeleton, 
  NotificationsPageSkeleton,
  CalendarPageSkeleton,
  LeaderboardPageSkeleton,
  MyReviewsPageSkeleton,
  FavoritesPageSkeleton,
  DisputesPageSkeleton,
} from './CommonSkeletons';
import { AdminShellSkeleton } from './AppShellSkeleton';
import { TaskListSkeleton } from '@/components/discover/DiscoverSkeleton';
import { MyOfficeOverviewSkeleton } from '@/components/profile/MyOfficeSkeleton';
import { BidDetailsSkeleton } from '@/components/BidDetailsSkeleton';
import { Skeleton } from '@/components/ui/skeleton';

// Generic page skeleton for pages without specific skeletons
const GenericPageSkeleton = () => (
  <div className="min-h-screen bg-background pb-20 lg:pb-6 lg:pl-64">
    <div className="p-4 space-y-4">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-32 w-full rounded-xl" />
      <Skeleton className="h-24 w-full rounded-xl" />
      <Skeleton className="h-24 w-full rounded-xl" />
    </div>
  </div>
);

// Map routes to their specific skeletons (content only, no shell wrapper)
const getSkeletonContent = (pathname: string): React.ReactNode => {
  // Exact matches first
  switch (pathname) {
    case '/':
      return <ClientHomeSkeleton />;
    case '/tasker':
      return <TaskerHomeSkeleton />;
    case '/discover':
      return <TaskListSkeleton />;
    case '/messages':
      return <MessagesPageSkeleton />;
    case '/profile':
      return <ProfileMenuSkeleton />;
    case '/profile-page':
      return <ProfileMenuSkeleton />;
    case '/wallet':
      return <WalletPageSkeleton />;
    case '/transactions':
      return <TransactionsPageSkeleton />;
    case '/notifications':
      return <NotificationsPageSkeleton />;
    case '/calendar':
      return <CalendarPageSkeleton />;
    case '/leaderboard':
      return <LeaderboardPageSkeleton />;
    case '/my-reviews':
    case '/reviews':
      return <MyReviewsPageSkeleton />;
    case '/favorites':
      return <FavoritesPageSkeleton />;
    case '/disputes':
      return <DisputesPageSkeleton />;
    case '/my-tasks':
    case '/tasker-my-tasks':
      return <MyOfficeOverviewSkeleton />;
    default:
      // Pattern matches
      if (pathname.startsWith('/tasks/') || pathname.startsWith('/task/')) {
        return <TaskDetailSkeleton />;
      } else if (pathname.startsWith('/bid/')) {
        return <BidDetailsSkeleton />;
      } else if (pathname.startsWith('/taskers/')) {
        return <TaskerProfileSkeleton />;
      } else {
        return <GenericPageSkeleton />;
      }
  }
};

// Get full skeleton with shell for a route
const getSkeletonForRoute = (pathname: string): React.ReactNode => {
  // Admin routes - no sidebar/bottom nav wrapper needed (AdminShellSkeleton includes its own shell)
  if (pathname.startsWith('/admin')) {
    return <AdminShellSkeleton />;
  }

  const content = getSkeletonContent(pathname);

  // Check if the skeleton already includes the shell (ProfileMenuSkeleton does)
  const skeletonsWithBuiltInShell = ['/profile', '/profile-page'];
  if (skeletonsWithBuiltInShell.includes(pathname)) {
    return (
      <>
        <SidebarNav />
        {content}
        <BottomNav />
      </>
    );
  }

  // Wrap with app shell (sidebar + bottom nav) for other routes
  return (
    <>
      <SidebarNav />
      {content}
      <BottomNav />
    </>
  );
};

// Route-aware skeleton that shows the correct skeleton for the current route
export const RouteAwareSkeleton = () => {
  const location = useLocation();
  return <>{getSkeletonForRoute(location.pathname)}</>;
};

// For use outside of Router context (like in ProtectedRoute before navigation)
export const RouteAwareSkeletonByPath = ({ pathname }: { pathname: string }) => {
  return <>{getSkeletonForRoute(pathname)}</>;
};
