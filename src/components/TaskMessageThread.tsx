// Placeholder component
interface TaskMessageThreadProps {
  taskId: string;
  taskTitle: string;
  onBack: () => void;
}

export const TaskMessageThread = ({ taskId, taskTitle, onBack }: TaskMessageThreadProps) => {
  return <div>Task Message Thread</div>;
};
