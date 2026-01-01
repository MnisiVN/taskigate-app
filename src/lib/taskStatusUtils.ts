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
 * Color scheme:
 * - Blue (info): Open - available for bids
 * - Amber (warning): Assigned Not Funded - awaiting payment
 * - Indigo (active): Assigned Funded, In Progress - work in motion
 * - Orange (pending): Awaiting Client Review - needs client attention
 * - Emerald (success): Completed - successfully done
 * - Red (destructive): Disputed, Escalated - serious issues
 * - Rose (issue): Issue Raised - needs tasker response
 * - Teal (resolved): Issue Resolved - moving forward
 * - Gray (outline): Cancelled - inactive
 */
export const getStatusConfig = (status: TaskStatus | string): StatusConfig => {
  const statusLower = status?.toLowerCase().replace(/\s+/g, "_") || '';
  
  switch (statusLower) {
    case 'open':
      return {
        label: 'Open',
        variant: 'info',
        colorClasses: 'bg-blue-500/10 text-blue-600 border-blue-500/20 dark:text-blue-400',
        textColorClass: 'text-blue-600 dark:text-blue-400',
      };
    case 'assigned_not_funded':
      return {
        label: 'Awaiting Payment',
        variant: 'warning',
        colorClasses: 'bg-amber-500/10 text-amber-600 border-amber-500/20 dark:text-amber-400',
        textColorClass: 'text-amber-600 dark:text-amber-400',
      };
    case 'assigned_funded':
      return {
        label: 'Ready to Start',
        variant: 'active',
        colorClasses: 'bg-indigo-500/10 text-indigo-600 border-indigo-500/20 dark:text-indigo-400',
        textColorClass: 'text-indigo-600 dark:text-indigo-400',
      };
    // Legacy status - fallback to assigned_not_funded behavior
    case 'assigned':
      return {
        label: 'Assigned',
        variant: 'warning',
        colorClasses: 'bg-amber-500/10 text-amber-600 border-amber-500/20 dark:text-amber-400',
        textColorClass: 'text-amber-600 dark:text-amber-400',
      };
    // Legacy status - fallback to assigned_funded behavior
    case 'funded':
    case 'in_escrow':
      return {
        label: 'Ready to Start',
        variant: 'active',
        colorClasses: 'bg-indigo-500/10 text-indigo-600 border-indigo-500/20 dark:text-indigo-400',
        textColorClass: 'text-indigo-600 dark:text-indigo-400',
      };
    case 'in_progress':
      return {
        label: 'In Progress',
        variant: 'active',
        colorClasses: 'bg-indigo-500/10 text-indigo-600 border-indigo-500/20 dark:text-indigo-400',
        textColorClass: 'text-indigo-600 dark:text-indigo-400',
      };
    case 'completion_requested':
    case 'awaiting_review':
      return {
        label: 'Client Review',
        variant: 'pending',
        colorClasses: 'bg-orange-500/10 text-orange-600 border-orange-500/20 dark:text-orange-400',
        textColorClass: 'text-orange-600 dark:text-orange-400',
      };
    case 'completed':
      return {
        label: 'Completed',
        variant: 'success',
        colorClasses: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:text-emerald-400',
        textColorClass: 'text-emerald-600 dark:text-emerald-400',
      };
    case 'disputed':
      return {
        label: 'Disputed',
        variant: 'destructive',
        colorClasses: 'bg-red-500/10 text-red-600 border-red-500/20 dark:text-red-400',
        textColorClass: 'text-red-600 dark:text-red-400',
      };
    case 'escalated':
      return {
        label: 'Escalated',
        variant: 'destructive',
        colorClasses: 'bg-red-500/10 text-red-600 border-red-500/20 dark:text-red-400',
        textColorClass: 'text-red-600 dark:text-red-400',
      };
    case 'cancelled':
    case 'cancelled_pending_refund':
      return {
        label: 'Cancelled',
        variant: 'outline',
        colorClasses: 'bg-gray-500/10 text-gray-600 border-gray-500/20 dark:text-gray-400',
        textColorClass: 'text-gray-600 dark:text-gray-400',
      };
    case 'amendment_requested':
      return {
        label: 'Issue Raised',
        variant: 'issue',
        colorClasses: 'bg-rose-500/10 text-rose-600 border-rose-500/20 dark:text-rose-400',
        textColorClass: 'text-rose-600 dark:text-rose-400',
      };
    case 'amendment_approved':
      return {
        label: 'Issue Resolved',
        variant: 'resolved',
        colorClasses: 'bg-teal-500/10 text-teal-600 border-teal-500/20 dark:text-teal-400',
        textColorClass: 'text-teal-600 dark:text-teal-400',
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
