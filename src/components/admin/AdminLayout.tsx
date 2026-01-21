import { Navigate, Outlet } from 'react-router-dom';
import { AdminSidebar } from './AdminSidebar';
import { useAdminRole } from '@/hooks/useAdminRole';
import { useAuth } from '@/contexts/AuthContext';
import { AdminShellSkeleton } from '@/components/skeletons/AppShellSkeleton';
import { isAdminMode } from '@/lib/appMode';

export const AdminLayout = () => {
  const { user, loading: authLoading } = useAuth();
  const { data: isAdmin, isLoading: roleLoading } = useAdminRole();

  // Show admin skeleton while checking auth/role
  if (authLoading || roleLoading) {
    return <AdminShellSkeleton />;
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (!isAdmin) {
    // In admin mode, redirect to auth with error state (since "/" doesn't exist)
    // In other modes, redirect to home
    if (isAdminMode) {
      return <Navigate to="/auth" replace state={{ error: 'admin_required' }} />;
    }
    return <Navigate to="/" replace />;
  }

  return (
    <div className="min-h-screen flex bg-background">
      <AdminSidebar />
      <main className="flex-1 overflow-hidden flex flex-col">
        <div className="p-4 flex-1 overflow-hidden flex flex-col">
          <Outlet />
        </div>
      </main>
    </div>
  );
};
