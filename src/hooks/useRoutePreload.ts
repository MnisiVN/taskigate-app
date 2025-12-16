import { useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';

// Define route components for preloading - comprehensive list
const routeComponents = {
  '/discover': () => import('@/pages/Discover'),
  '/my-tasks': () => import('@/pages/MyTasksRouter'),
  '/tasker-my-tasks': () => import('@/pages/TaskerMyTasks'),
  '/messages': () => import('@/pages/Messages'),
  '/post-task': () => import('@/pages/PostTask'),
  '/post-task-options': () => import('@/pages/PostTaskOptions'),
  '/all-templates': () => import('@/pages/AllTemplates'),
  '/profile': () => import('@/pages/Profile'),
  '/profile-page': () => import('@/pages/ProfilePage'),
  '/wallet': () => import('@/pages/Wallet'),
  '/payments': () => import('@/pages/Payments'),
  '/notifications': () => import('@/pages/Notifications'),
  '/notifications-settings': () => import('@/pages/NotificationsSettings'),
  '/categories': () => import('@/pages/Categories'),
  '/tasker': () => import('@/pages/TaskerHome'),
  '/client-home': () => import('@/pages/ClientHome'),
  '/task': () => import('@/pages/TaskDetail'),
  '/bid': () => import('@/pages/BidDetails'),
  '/tasker-profile': () => import('@/pages/TaskerProfile'),
  '/reviews': () => import('@/pages/Reviews'),
  '/calendar': () => import('@/pages/Calendar'),
  '/transactions': () => import('@/pages/Transactions'),
  '/analytics': () => import('@/pages/Analytics'),
  '/favorites': () => import('@/pages/Favorites'),
  '/disputes': () => import('@/pages/Disputes'),
  '/settings': () => import('@/pages/Settings'),
  '/support': () => import('@/pages/Support'),
  '/leaderboard': () => import('@/pages/Leaderboard'),
  '/tier-progress': () => import('@/pages/TierProgress'),
  '/tasker-onboarding': () => import('@/pages/TaskerOnboarding'),
} as const;

// Navigation patterns: current route -> likely next routes (in order of likelihood)
const navigationPatterns: Record<string, string[]> = {
  '/': ['/discover', '/my-tasks', '/post-task-options', '/messages', '/wallet', '/payments'],
  '/tasker': ['/discover', '/tasker-my-tasks', '/messages', '/wallet', '/leaderboard', '/tier-progress'],
  '/client-home': ['/discover', '/my-tasks', '/post-task-options', '/messages', '/payments'],
  '/discover': ['/task', '/messages', '/my-tasks', '/tasker-my-tasks'],
  '/my-tasks': ['/task', '/messages', '/post-task-options'],
  '/tasker-my-tasks': ['/task', '/messages', '/wallet'],
  '/post-task-options': ['/post-task', '/all-templates', '/categories'],
  '/all-templates': ['/post-task'],
  '/categories': ['/post-task', '/discover'],
  '/task': ['/bid', '/messages', '/tasker-profile'],
  '/bid': ['/task', '/messages'],
  '/messages': ['/task'],
  '/profile-page': ['/wallet', '/payments', '/notifications', '/settings'],
  '/wallet': ['/transactions', '/analytics', '/tier-progress'],
  '/payments': ['/transactions', '/wallet'],
  '/notifications': ['/task', '/messages', '/notifications-settings'],
  '/leaderboard': ['/tasker-profile', '/tier-progress'],
  '/tier-progress': ['/leaderboard', '/wallet'],
  '/settings': ['/notifications-settings', '/support'],
};

// Cache for already preloaded routes
const preloadedRoutes = new Set<string>();

export function useRoutePreload() {
  const location = useLocation();

  const preloadRoute = useCallback((route: string) => {
    // Skip if already preloaded
    if (preloadedRoutes.has(route)) return;

    const loader = routeComponents[route as keyof typeof routeComponents];
    if (loader) {
      // Mark as preloaded before loading to prevent duplicate calls
      preloadedRoutes.add(route);
      // Preload the component
      loader().catch(() => {
        // Remove from cache if preload fails so it can be retried
        preloadedRoutes.delete(route);
      });
    }
  }, []);

  const preloadRoutes = useCallback((routes: string[]) => {
    routes.forEach(route => preloadRoute(route));
  }, [preloadRoute]);

  // Preload likely next routes based on current location
  useEffect(() => {
    const currentPath = location.pathname;
    
    // Find matching pattern (handle dynamic routes like /task/:id)
    let patternKey = currentPath;
    if (currentPath.startsWith('/task/')) patternKey = '/task';
    else if (currentPath.startsWith('/bid/')) patternKey = '/bid';
    
    const likelyRoutes = navigationPatterns[patternKey];
    
    if (likelyRoutes) {
      // Delay preloading slightly to not interfere with current page load
      const timeoutId = setTimeout(() => {
        preloadRoutes(likelyRoutes);
      }, 1000);

      return () => clearTimeout(timeoutId);
    }
  }, [location.pathname, preloadRoutes]);

  // Return manual preload function for specific use cases
  return { preloadRoute, preloadRoutes };
}

// Hook for preloading on hover/focus (for nav links)
export function useNavLinkPreload(to: string) {
  const { preloadRoute } = useRoutePreload();

  const handleMouseEnter = useCallback(() => {
    preloadRoute(to);
  }, [preloadRoute, to]);

  const handleFocus = useCallback(() => {
    preloadRoute(to);
  }, [preloadRoute, to]);

  return {
    onMouseEnter: handleMouseEnter,
    onFocus: handleFocus,
  };
}
