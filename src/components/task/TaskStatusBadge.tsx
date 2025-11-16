import { Badge } from "@/components/ui/badge";
import type { Database } from "@/integrations/supabase/types";

type TaskStatus = Database['public']['Enums']['task_status'];

interface TaskStatusBadgeProps {
  status: TaskStatus;
  size?: 'sm' | 'md';
}

export function TaskStatusBadge({ status, size = 'md' }: TaskStatusBadgeProps) {
  const getStatusConfig = (status: TaskStatus) => {
    switch (status) {
      case 'open':
        return { label: 'Open', variant: 'default' as const };
      case 'assigned':
      case 'funded':
        return { label: 'Assigned', variant: 'default' as const };
      case 'in_escrow':
        return { label: 'In Escrow', variant: 'default' as const };
      case 'in_progress':
        return { label: 'In Progress', variant: 'default' as const };
      case 'completion_requested':
      case 'awaiting_review':
        return { label: 'Awaiting Review', variant: 'warning' as const };
      case 'completed':
        return { label: 'Completed', variant: 'success' as const };
      case 'disputed':
        return { label: 'Disputed', variant: 'destructive' as const };
      case 'cancelled':
      case 'cancelled_pending_refund':
        return { label: 'Cancelled', variant: 'outline' as const };
      case 'amendment_requested':
        return { label: 'Amendment Requested', variant: 'warning' as const };
      case 'amendment_approved':
        return { label: 'Amendment Approved', variant: 'default' as const };
      default:
        return { label: status, variant: 'outline' as const };
    }
  };

  const config = getStatusConfig(status);
  const sizeClass = size === 'sm' ? 'text-xs px-2 py-0.5' : '';

  return (
    <Badge variant={config.variant} className={sizeClass}>
      {config.label}
    </Badge>
  );
}
