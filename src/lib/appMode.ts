// Centralized app mode configuration for multi-port deployment
// Each port builds with a different VITE_APP_MODE value

export type AppMode = 'landing' | 'app' | 'admin' | 'full';

export const APP_MODE: AppMode = 
  (import.meta.env.VITE_APP_MODE as AppMode) || 'full';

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
