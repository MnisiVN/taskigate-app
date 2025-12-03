import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface NewTasksNotificationProps {
  count: number;
  onRefresh: () => void;
  isRefreshing?: boolean;
}

export const NewTasksNotification = ({ 
  count, 
  onRefresh,
  isRefreshing = false 
}: NewTasksNotificationProps) => {
  if (count <= 0) return null;

  return (
    <div className="sticky top-[57px] z-10 flex justify-center py-2 px-3">
      <Button
        variant="secondary"
        size="sm"
        onClick={onRefresh}
        disabled={isRefreshing}
        className="rounded-full shadow-lg border border-border bg-primary text-primary-foreground hover:bg-primary/90 gap-2"
      >
        <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
        {count} new {count === 1 ? 'task' : 'tasks'} available
      </Button>
    </div>
  );
};
