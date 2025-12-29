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
        // Blue - available/open for bids
        return { label: 'Open', variant: 'info' as const };
      case 'assigned':
        // Indigo - progress initiated
        return { label: 'Assigned', variant: 'active' as const };
      case 'funded':
      case 'in_escrow':
        // Indigo - funds secured
        return { label: 'In Escrow', variant: 'active' as const };
      case 'in_progress':
        // Indigo - work in progress
        return { label: 'In Progress', variant: 'active' as const };
      case 'completion_requested':
      case 'awaiting_review':
        // Orange/pending - needs client attention
        return { label: 'Awaiting Client Review', variant: 'pending' as const };
      case 'completed':
        // Green - successfully done
        return { label: 'Completed', variant: 'success' as const };
      case 'disputed':
        // Red - serious issue
        return { label: 'Disputed', variant: 'destructive' as const };
      case 'cancelled':
      case 'cancelled_pending_refund':
        // Gray - inactive
        return { label: 'Cancelled', variant: 'outline' as const };
      case 'amendment_requested':
        // Rose - issue raised, needs response
        return { label: 'Issue Raised', variant: 'issue' as const };
      case 'amendment_approved':
        // Teal - issue resolved, moving forward
        return { label: 'Issue Resolved', variant: 'resolved' as const };
      case 'escalated':
        // Red - escalated to admin
        return { label: 'Escalated', variant: 'destructive' as const };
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
