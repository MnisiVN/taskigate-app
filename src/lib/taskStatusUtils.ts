import type { Database } from "@/integrations/supabase/types";

type TaskStatus = Database['public']['Enums']['task_status'];

export interface StatusConfig {
  label: string;
  variant: 'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'destructive' | 'accent' | 'outline' | 'info' | 'active' | 'pending' | 'issue' | 'resolved';
  colorClasses: string;
  textColorClass: string;
}

/**
 * Centralized status configuration for consistent display across the app
 * 
 * Color scheme (using theme tokens):
 * - Primary (info): Open - available for bids
 * - Warning: Assigned Not Funded, Awaiting Payment - needs attention
 * - Primary (active): Assigned Funded, In Progress - work in motion
 * - Warning (pending): Awaiting Client Review - needs client attention
 * - Success: Completed - successfully done
 * - Destructive: Disputed, Escalated - serious issues
 * - Destructive (issue): Issue Raised - needs tasker response
 * - Success (resolved): Issue Resolved - moving forward
 * - Muted (outline): Cancelled - inactive
 */
export const getStatusConfig = (status: TaskStatus | string): StatusConfig => {
  const statusLower = status?.toLowerCase().replace(/\s+/g, "_") || '';
  
  switch (statusLower) {
    case 'open':
      return {
        label: 'Open',
        variant: 'info',
        colorClasses: 'bg-primary/10 text-primary border-primary/20',
        textColorClass: 'text-primary',
      };
    case 'assigned_not_funded':
      return {
        label: 'Awaiting Payment',
        variant: 'warning',
        colorClasses: 'bg-warning/10 text-warning-foreground border-warning/20',
        textColorClass: 'text-warning-foreground',
      };
    case 'assigned_funded':
      return {
        label: 'Ready to Start',
        variant: 'active',
        colorClasses: 'bg-primary/15 text-primary border-primary/30',
        textColorClass: 'text-primary',
      };
    // Legacy status - fallback to assigned_not_funded behavior
    case 'assigned':
      return {
        label: 'Assigned',
        variant: 'warning',
        colorClasses: 'bg-warning/10 text-warning-foreground border-warning/20',
        textColorClass: 'text-warning-foreground',
      };
    // Legacy status - fallback to assigned_funded behavior
    case 'funded':
    case 'in_escrow':
      return {
        label: 'Ready to Start',
        variant: 'active',
        colorClasses: 'bg-primary/15 text-primary border-primary/30',
        textColorClass: 'text-primary',
      };
    case 'in_progress':
      return {
        label: 'In Progress',
        variant: 'active',
        colorClasses: 'bg-primary/15 text-primary border-primary/30',
        textColorClass: 'text-primary',
      };
    case 'completion_requested':
    case 'awaiting_review':
      return {
        label: 'Client Review',
        variant: 'pending',
        colorClasses: 'bg-warning/15 text-warning-foreground border-warning/30',
        textColorClass: 'text-warning-foreground',
      };
    case 'completed':
      return {
        label: 'Completed',
        variant: 'success',
        colorClasses: 'bg-success/10 text-success border-success/20',
        textColorClass: 'text-success',
      };
    case 'disputed':
      return {
        label: 'Disputed',
        variant: 'destructive',
        colorClasses: 'bg-destructive/10 text-destructive border-destructive/20',
        textColorClass: 'text-destructive',
      };
    case 'escalated':
      return {
        label: 'Escalated',
        variant: 'destructive',
        colorClasses: 'bg-destructive/10 text-destructive border-destructive/20',
        textColorClass: 'text-destructive',
      };
    case 'cancelled':
    case 'cancelled_pending_refund':
      return {
        label: 'Cancelled',
        variant: 'outline',
        colorClasses: 'bg-muted/50 text-muted-foreground border-border',
        textColorClass: 'text-muted-foreground',
      };
    case 'issue_raised':
      return {
        label: 'Issue Raised',
        variant: 'issue',
        colorClasses: 'bg-destructive/10 text-destructive border-destructive/20',
        textColorClass: 'text-destructive',
      };
    case 'amendment_approved':
      return {
        label: 'Issue Resolved',
        variant: 'resolved',
        colorClasses: 'bg-success/15 text-success border-success/30',
        textColorClass: 'text-success',
      };
    default:
      return {
        label: status || 'Unknown',
        variant: 'outline',
        colorClasses: 'bg-muted text-muted-foreground border-border',
        textColorClass: 'text-muted-foreground',
      };
  }
};

/**
 * Get just the color classes for a status (for custom badge implementations)
 */
export const getStatusColorClasses = (status: string): string => {
  return getStatusConfig(status).colorClasses;
};

/**
 * Get just the label for a status
 */
export const getStatusLabel = (status: string): string => {
  return getStatusConfig(status).label;
};

/**
 * Get just the text color class for a status
 */
export const getStatusTextColor = (status: string): string => {
  return getStatusConfig(status).textColorClass;
};
