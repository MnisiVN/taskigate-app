import { useLocation } from 'react-router-dom';
import { SidebarNav } from '@/components/layout/SidebarNav';
import { BottomNav } from '@/components/BottomNav';
import { ClientHomeSkeleton, TaskerHomeSkeleton } from './HomePageSkeleton';
import { TaskDetailSkeleton } from './TaskDetailSkeleton';
import { MessagesPageSkeleton } from './MessagesSkeleton';
import { ProfilePageSkeleton } from './ProfileSkeleton';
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
  <div className="min-h-screen bg-background p-4 space-y-4">
    <Skeleton className="h-8 w-48" />
    <Skeleton className="h-32 w-full rounded-xl" />
    <Skeleton className="h-24 w-full rounded-xl" />
    <Skeleton className="h-24 w-full rounded-xl" />
  </div>
);

// Map routes to their specific skeletons
const getSkeletonForRoute = (pathname: string): React.ReactNode => {
  // Admin routes - no sidebar/bottom nav wrapper needed
  if (pathname.startsWith('/admin')) {
    return <AdminShellSkeleton />;
  }

  // Get the skeleton content based on route
  let content: React.ReactNode;

  // Exact matches first
  switch (pathname) {
    case '/':
      content = <ClientHomeSkeleton />;
      break;
    case '/tasker':
      content = <TaskerHomeSkeleton />;
      break;
    case '/discover':
      content = <TaskListSkeleton />;
      break;
    case '/messages':
      content = <MessagesPageSkeleton />;
      break;
    case '/profile':
    case '/profile-page':
      content = <ProfilePageSkeleton />;
      break;
    case '/wallet':
      content = <WalletPageSkeleton />;
      break;
    case '/transactions':
      content = <TransactionsPageSkeleton />;
      break;
    case '/notifications':
      content = <NotificationsPageSkeleton />;
      break;
    case '/calendar':
      content = <CalendarPageSkeleton />;
      break;
    case '/leaderboard':
      content = <LeaderboardPageSkeleton />;
      break;
    case '/my-reviews':
    case '/reviews':
      content = <MyReviewsPageSkeleton />;
      break;
    case '/favorites':
      content = <FavoritesPageSkeleton />;
      break;
    case '/disputes':
      content = <DisputesPageSkeleton />;
      break;
    case '/my-tasks':
    case '/tasker-my-tasks':
      content = <MyOfficeOverviewSkeleton />;
      break;
    default:
      // Pattern matches
      if (pathname.startsWith('/tasks/') || pathname.startsWith('/task/')) {
        content = <TaskDetailSkeleton />;
      } else if (pathname.startsWith('/bid/')) {
        content = <BidDetailsSkeleton />;
      } else if (pathname.startsWith('/taskers/')) {
        content = <ProfilePageSkeleton />;
      } else {
        content = <GenericPageSkeleton />;
      }
  }

  // Wrap with app shell (sidebar + bottom nav) for non-admin routes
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
