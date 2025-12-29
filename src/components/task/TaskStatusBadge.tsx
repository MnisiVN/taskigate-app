import { Badge } from "@/components/ui/badge";
import { getStatusConfig } from "@/lib/taskStatusUtils";
import type { Database } from "@/integrations/supabase/types";

type TaskStatus = Database['public']['Enums']['task_status'];

interface TaskStatusBadgeProps {
  status: TaskStatus;
  size?: 'sm' | 'md';
}

export function TaskStatusBadge({ status, size = 'md' }: TaskStatusBadgeProps) {
  const config = getStatusConfig(status);
  const sizeClass = size === 'sm' ? 'text-xs px-2 py-0.5' : '';

  return (
    <Badge variant={config.variant} className={sizeClass}>
      {config.label}
    </Badge>
  );
}
