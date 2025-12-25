import { useEffect, lazy, Suspense } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2 } from 'lucide-react';
import { SidebarNav } from '@/components/layout/SidebarNav';
import { TaskerHomeSkeleton, ClientHomeSkeleton } from '@/components/skeletons/HomePageSkeleton';
import { OnboardingWalkthrough } from '@/components/OnboardingWalkthrough';
import { useOnboarding } from '@/hooks/useOnboarding';

// Lazy load home components to reduce initial bundle
const ClientHome = lazy(() => import('./ClientHome'));
const TaskerHome = lazy(() => import('./TaskerHome'));

const Index = () => {
  const { user, profile, loading } = useAuth();
  const navigate = useNavigate();
  const { showOnboarding, isLoading: onboardingLoading, completeOnboarding } = useOnboarding(user?.created_at);

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  // Show loading while authenticating or loading profile
  if (loading || (user && !profile) || onboardingLoading) {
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
      <Suspense fallback={profile?.role === 'tasker' ? <TaskerHomeSkeleton /> : <ClientHomeSkeleton />}>
        {profile?.role === 'tasker' ? <TaskerHome /> : <ClientHome />}
      </Suspense>
      
      {/* Onboarding for new users */}
      {showOnboarding && (
        <OnboardingWalkthrough onComplete={completeOnboarding} />
      )}
    </>
  );
};

export default Index;
