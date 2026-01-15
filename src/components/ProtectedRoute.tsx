import { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useAdminRole } from '@/hooks/useAdminRole';
import { AppShellSkeleton } from '@/components/skeletons/AppShellSkeleton';

interface ProtectedRouteProps {
  children: ReactNode;
  requiredRole?: 'client' | 'tasker' | 'admin';
}

export const ProtectedRoute = ({ children, requiredRole }: ProtectedRouteProps) => {
  const { user, profile, loading } = useAuth();
  const { data: isAdmin, isLoading: isAdminLoading } = useAdminRole();

  // Show skeleton while checking auth or admin role
  if (loading || (requiredRole === 'admin' && isAdminLoading)) {
    return <AppShellSkeleton />;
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
