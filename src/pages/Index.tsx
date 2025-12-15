import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2 } from 'lucide-react';
import { SidebarNav } from '@/components/layout/SidebarNav';
import ClientHome from './ClientHome';
import TaskerHome from './TaskerHome';

const Index = () => {
  const { user, profile, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  // Show loading while authenticating or loading profile
  if (loading || (user && !profile)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Redirect to auth if no user
  if (!user) {
    return null;
  }

  // Render with sidebar on desktop
  return (
    <>
      <SidebarNav />
      {profile?.role === 'tasker' ? <TaskerHome /> : <ClientHome />}
    </>
  );
};

export default Index;
