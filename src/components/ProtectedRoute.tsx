import { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useAdminRole } from '@/hooks/useAdminRole';
import { useAppRole } from '@/hooks/useAppRole';
import { RouteAwareSkeletonByPath } from '@/components/skeletons/RouteAwareSkeleton';
import { isAdminMode, isAppMode } from '@/lib/appMode';

interface ProtectedRouteProps {
  children: ReactNode;
  requiredRole?: 'client' | 'tasker' | 'admin';
}

export const ProtectedRoute = ({ children, requiredRole }: ProtectedRouteProps) => {
  const { user, profile, loading } = useAuth();
  const { data: isAdmin, isLoading: isAdminLoading } = useAdminRole();
  const { data: hasAppRole, isLoading: isAppRoleLoading } = useAppRole();
  const location = useLocation();

  // Determine if we need to wait for role checks based on current mode
  const needsAdminCheck = isAdminMode || requiredRole === 'admin';
  const needsAppCheck = isAppMode;

  // Show route-specific skeleton while checking auth or roles
  if (loading || (needsAdminCheck && isAdminLoading) || (needsAppCheck && isAppRoleLoading)) {
    return <RouteAwareSkeletonByPath pathname={location.pathname} />;
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  // Mode-based access control
  // Admin mode (port 3002): User MUST have admin role
  if (isAdminMode && !isAdmin) {
    return <Navigate to="/auth" replace state={{ error: 'admin_required' }} />;
  }

  // App mode (port 3001): User MUST have client or tasker role
  if (isAppMode && !hasAppRole) {
    return <Navigate to="/auth" replace state={{ error: 'app_role_required' }} />;
  }

  // For admin role requirement (regardless of mode), use secure has_role RPC check
  if (requiredRole === 'admin') {
    if (!isAdmin) {
      return <Navigate to="/" replace />;
    }
    return <>{children}</>;
  }

  // For other roles, check profile role
  if (requiredRole && profile?.role !== requiredRole) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};
