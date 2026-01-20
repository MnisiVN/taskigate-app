// Centralized app mode configuration for multi-port deployment
// Each port builds with a different VITE_APP_MODE value

export type AppMode = 'landing' | 'app' | 'admin' | 'full';

const detectModeFromPort = (): AppMode => {
  // Runtime fallback (useful for preview/dev). Production should set VITE_APP_MODE at build time.
  if (typeof window === 'undefined') return 'full';

  const port = window.location.port;
  if (port === '3000') return 'landing';
  if (port === '3001') return 'app';
  if (port === '3002') return 'admin';

  return 'full';
};

export const APP_MODE: AppMode =
  (import.meta.env.VITE_APP_MODE as AppMode) || detectModeFromPort();

export const isLandingMode = APP_MODE === 'landing';
export const isAppMode = APP_MODE === 'app';
export const isAdminMode = APP_MODE === 'admin';
export const isFullMode = APP_MODE === 'full';

// Check if auth should be enabled for this mode
export const isAuthEnabled = !isLandingMode;

// Check if a route is allowed in the current mode
export const isRouteAllowed = (path: string): boolean => {
  if (isFullMode) return true;
  
  if (isLandingMode) {
    return path === '/' || path.startsWith('/landing');
  }
  
  if (isAppMode) {
    return !path.startsWith('/admin');
  }
  
  if (isAdminMode) {
    return path.startsWith('/admin') || path === '/auth';
  }
  
  return true;
};
