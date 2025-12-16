import { useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';

// Define route components for preloading
const routeComponents = {
  '/discover': () => import('@/pages/Discover'),
  '/my-tasks': () => import('@/pages/MyTasks'),
  '/tasker-my-tasks': () => import('@/pages/TaskerMyTasks'),
  '/messages': () => import('@/pages/Messages'),
  '/post-task': () => import('@/pages/PostTask'),
  '/post-task-options': () => import('@/pages/PostTaskOptions'),
  '/profile-page': () => import('@/pages/ProfilePage'),
  '/wallet': () => import('@/pages/Wallet'),
  '/payments': () => import('@/pages/Payments'),
  '/notifications': () => import('@/pages/Notifications'),
  '/categories': () => import('@/pages/Categories'),
  '/tasker-home': () => import('@/pages/TaskerHome'),
  '/client-home': () => import('@/pages/ClientHome'),
  '/task': () => import('@/pages/TaskDetail'),
  '/bid': () => import('@/pages/BidDetails'),
  '/reviews': () => import('@/pages/Reviews'),
  '/calendar': () => import('@/pages/Calendar'),
  '/transactions': () => import('@/pages/Transactions'),
  '/analytics': () => import('@/pages/Analytics'),
} as const;

// Navigation patterns: current route -> likely next routes (in order of likelihood)
const navigationPatterns: Record<string, string[]> = {
  '/': ['/discover', '/my-tasks', '/post-task-options', '/messages'],
  '/tasker-home': ['/discover', '/tasker-my-tasks', '/messages', '/wallet'],
  '/client-home': ['/discover', '/my-tasks', '/post-task-options', '/messages', '/payments'],
  '/discover': ['/task', '/messages', '/my-tasks'],
  '/my-tasks': ['/task', '/messages', '/post-task-options'],
  '/tasker-my-tasks': ['/task', '/messages', '/wallet'],
  '/post-task-options': ['/post-task', '/categories'],
  '/categories': ['/post-task'],
  '/task': ['/bid', '/messages'],
  '/messages': ['/task'],
  '/profile-page': ['/wallet', '/payments', '/notifications'],
  '/wallet': ['/transactions', '/analytics'],
  '/payments': ['/transactions'],
  '/notifications': ['/task', '/messages'],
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
