import { useLocation } from 'react-router-dom';
import { ClientHomeSkeleton, TaskerHomeSkeleton } from './HomePageSkeleton';
import { TaskDetailsSkeleton } from '@/components/TaskDetailsSkeleton';
import { TaskerProfileSkeleton } from './ProfileSkeleton';
import { AdminShellSkeleton } from './AppShellSkeleton';
import { BidDetailsSkeleton } from '@/components/BidDetailsSkeleton';
import { Skeleton } from '@/components/ui/skeleton';
import { SidebarNav } from '@/components/layout/SidebarNav';
import { BottomNav } from '@/components/BottomNav';
import {
  MyTasksPageSkeleton,
  DiscoverPageSkeleton,
  MessagesPageFullSkeleton,
  WalletPageFullSkeleton,
  NotificationsPageFullSkeleton,
  ProfilePageFullSkeleton,
} from './PageSkeletons';

// Generic page skeleton for pages without specific skeletons
const GenericPageSkeleton = () => (
  <>
    <SidebarNav />
    <div className="min-h-screen bg-background pb-20 lg:pb-6 lg:pl-64">
      <div className="p-4 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
      </div>
    </div>
    <BottomNav />
  </>
);

// Get full skeleton for a route - all skeletons include their own shell
const getSkeletonForRoute = (pathname: string): React.ReactNode => {
  // Landing routes - simple centered spinner (no app shell)
  if (pathname.startsWith('/landing')) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  // Admin routes
  if (pathname.startsWith('/admin')) {
    return <AdminShellSkeleton />;
  }

  // Exact matches - each skeleton includes SidebarNav + BottomNav
  switch (pathname) {
    case '/':
      return <ClientHomeSkeleton />;
    case '/tasker':
      return <TaskerHomeSkeleton />;
    case '/discover':
      return <DiscoverPageSkeleton />;
    case '/messages':
      return <MessagesPageFullSkeleton />;
    case '/profile':
    case '/profile-page':
      return <ProfilePageFullSkeleton />;
    case '/wallet':
      return <WalletPageFullSkeleton />;
    case '/notifications':
      return <NotificationsPageFullSkeleton />;
    case '/my-tasks':
    case '/tasker-my-tasks':
      return <MyTasksPageSkeleton />;
    default:
      // Pattern matches
      if (pathname.startsWith('/tasks/') || pathname.startsWith('/task/')) {
        return <TaskDetailsSkeleton />;
      } else if (pathname.startsWith('/bid/')) {
        return <BidDetailsSkeleton />;
      } else if (pathname.startsWith('/taskers/')) {
        return <TaskerProfileSkeleton />;
      } else {
        return <GenericPageSkeleton />;
      }
  }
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
