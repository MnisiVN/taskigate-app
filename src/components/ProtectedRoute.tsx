import { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useAdminRole } from '@/hooks/useAdminRole';
import { RouteAwareSkeletonByPath } from '@/components/skeletons/RouteAwareSkeleton';

interface ProtectedRouteProps {
  children: ReactNode;
  requiredRole?: 'client' | 'tasker' | 'admin';
}

export const ProtectedRoute = ({ children, requiredRole }: ProtectedRouteProps) => {
  const { user, profile, loading } = useAuth();
  const { data: isAdmin, isLoading: isAdminLoading } = useAdminRole();
  const location = useLocation();

  // Show route-specific skeleton while checking auth or admin role
  if (loading || (requiredRole === 'admin' && isAdminLoading)) {
    return <RouteAwareSkeletonByPath pathname={location.pathname} />;
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  // For admin role, use secure has_role RPC check via user_roles table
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
