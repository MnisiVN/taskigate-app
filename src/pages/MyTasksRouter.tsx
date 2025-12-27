import { useAuth } from '@/contexts/AuthContext';
import { Loader2, RefreshCw, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import MyTasks from './MyTasks';
import TaskerMyTasks from './TaskerMyTasks';

const MyTasksRouter = () => {
  const { profile, loading, profileStatus, profileError, retryProfileLoad, signOut, user } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Show loading while profile is being fetched
  if (profileStatus === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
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

  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (profile.role === 'tasker') {
    return <TaskerMyTasks />;
  }

  return <MyTasks />;
};

export default MyTasksRouter;
