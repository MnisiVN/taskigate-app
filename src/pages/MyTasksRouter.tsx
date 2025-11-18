import { useAuth } from '@/contexts/AuthContext';
import { Loader2 } from 'lucide-react';
import MyTasks from './MyTasks';
import TaskerMyTasks from './TaskerMyTasks';

const MyTasksRouter = () => {
  const { profile, loading } = useAuth();

  if (loading || !profile) {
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
