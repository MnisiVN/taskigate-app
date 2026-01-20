import { useEffect, lazy, Suspense } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { RefreshCw, LogOut } from 'lucide-react';
import { SidebarNav } from '@/components/layout/SidebarNav';
import { BottomNav } from '@/components/BottomNav';
import { TaskerHomeSkeleton, ClientHomeSkeleton } from '@/components/skeletons/HomePageSkeleton';
import { OnboardingWalkthrough } from '@/components/OnboardingWalkthrough';
import { useOnboarding } from '@/hooks/useOnboarding';
import { Button } from '@/components/ui/button';
import { isLandingMode } from '@/lib/appMode';

// Lazy load home components to reduce initial bundle
const ClientHome = lazy(() => import('./ClientHome'));
const TaskerHome = lazy(() => import('./TaskerHome'));

const Index = () => {
  const { user, profile, loading, profileStatus, profileError, retryProfileLoad, signOut } = useAuth();
  const navigate = useNavigate();
  const { showOnboarding, isLoading: onboardingLoading, completeOnboarding } = useOnboarding(user?.created_at);

  // Landing mode: redirect immediately to landing page
  useEffect(() => {
    if (isLandingMode) {
      navigate('/landing', { replace: true });
    }
  }, [navigate]);

  useEffect(() => {
    if (!loading && !user && !isLandingMode) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  // Redirect admins to admin dashboard
  useEffect(() => {
    if (!loading && profile?.role === 'admin') {
      navigate('/admin');
    }
  }, [profile, loading, navigate]);

  // Landing mode: don't render anything (redirect handles it)
  if (isLandingMode) {
    return null;
  }

  // Show skeleton while authenticating or loading profile
  // Don't show sidebar/nav shell during auth loading - only show content skeleton
  if (loading || onboardingLoading || profileStatus === 'loading') {
    return <ClientHomeSkeleton />
  }

  // Redirect to auth if no user
  if (!user) {
    return null;
  }

  // Show recovery UI if profile failed to load
  if (profileStatus === 'error' || (user && !profile)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4 p-6 max-w-sm">
          <div className="w-16 h-16 mx-auto rounded-full bg-destructive/10 flex items-center justify-center">
            <RefreshCw className="h-8 w-8 text-destructive" />
          </div>
          <h2 className="text-xl font-semibold">Unable to load profile</h2>
          <p className="text-muted-foreground text-sm">
            {profileError || 'There was a problem loading your profile. Please try again.'}
          </p>
          <div className="flex flex-col gap-2 pt-2">
            <Button onClick={retryProfileLoad} className="w-full">
              <RefreshCw className="h-4 w-4 mr-2" />
              Retry
            </Button>
            <Button variant="outline" onClick={signOut} className="w-full">
              <LogOut className="h-4 w-4 mr-2" />
              Sign out
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Render with sidebar on desktop
  return (
    <>
      <SidebarNav />
      <Suspense fallback={profile?.role === 'tasker' ? <TaskerHomeSkeleton /> : <ClientHomeSkeleton />}>
        {profile?.role === 'tasker' ? <TaskerHome /> : <ClientHome />}
      </Suspense>
      <BottomNav />
      
      {/* Onboarding for new users */}
      {showOnboarding && (
        <OnboardingWalkthrough onComplete={completeOnboarding} />
      )}
    </>
  );
};

export default Index;
