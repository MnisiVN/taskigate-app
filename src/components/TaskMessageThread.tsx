// Stub for TaskMessageThread component
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

interface TaskMessageThreadProps {
  taskId: string;
  taskTitle?: string;
  onBack?: () => void;
}

export const TaskMessageThread = ({ taskId, taskTitle, onBack }: TaskMessageThreadProps) => {
  return (
    <Card className="p-6">
      {onBack && (
        <Button variant="ghost" size="sm" onClick={onBack} className="mb-4">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
      )}
      <h3 className="font-semibold mb-2">{taskTitle || 'Task Messages'}</h3>
      <p className="text-muted-foreground">Messages for task {taskId}</p>
    </Card>
  );
};
