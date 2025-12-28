import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface JobRun {
  id: string;
  job_name: string;
  status: string;
  started_at: string;
  completed_at: string | null;
  items_processed: number;
  errors_count: number;
  result_summary: Record<string, any>;
  error_details: string | null;
  created_at: string;
}

export interface ScheduledJob {
  name: string;
  displayName: string;
  description: string;
  schedule: string;
  scheduleReadable: string;
  isActive: boolean;
  functionName: string;
}

// Static list of configured scheduled jobs
export const SCHEDULED_JOBS: ScheduledJob[] = [
  {
    name: 'cleanup-expired-escrows',
    displayName: 'Cleanup Expired Escrows',
    description: 'Cancels tasks and rejects bids for escrows not paid within 48 hours',
    schedule: '0 * * * *',
    scheduleReadable: 'Every hour',
    isActive: true,
    functionName: 'cleanup-expired-escrows',
  },
  {
    name: 'auto-approve-completions',
    displayName: 'Auto-Approve Completions',
    description: 'Automatically approves task completions after 24-hour review window',
    schedule: '0 * * * *',
    scheduleReadable: 'Every hour',
    isActive: true,
    functionName: 'auto-approve-completions',
  },
  {
    name: 'auto-dispute-amendments',
    displayName: 'Auto-Dispute Amendments',
    description: 'Creates disputes for amendments not responded to within 48 hours',
    schedule: '0 * * * *',
    scheduleReadable: 'Every hour',
    isActive: true,
    functionName: 'auto-dispute-amendments',
  },
];

// Database triggers info (informational only)
export const DATABASE_TRIGGERS = [
  {
    name: 'log_task_status_change',
    table: 'tasks',
    event: 'INSERT/UPDATE',
    description: 'Logs task status changes to task_status_history',
  },
  {
    name: 'notify_new_bid',
    table: 'bids',
    event: 'INSERT',
    description: 'Sends notification when a new bid is placed',
  },
  {
    name: 'notify_bid_status_change',
    table: 'bids',
    event: 'UPDATE',
    description: 'Notifies tasker when bid is accepted/rejected',
  },
  {
    name: 'notify_task_status_change',
    table: 'tasks',
    event: 'UPDATE',
    description: 'Notifies participants when task status changes',
  },
  {
    name: 'notify_new_message',
    table: 'messages',
    event: 'INSERT',
    description: 'Sends notification for new messages',
  },
  {
    name: 'notify_preferred_tasker',
    table: 'tasks',
    event: 'INSERT',
    description: 'Notifies preferred tasker when invited to bid',
  },
  {
    name: 'auto_suspend_on_strikes',
    table: 'strikes',
    event: 'INSERT',
    description: 'Auto-suspends users with 3+ active strikes',
  },
  {
    name: 'auto_issue_strike_on_dispute_resolution',
    table: 'disputes',
    event: 'UPDATE',
    description: 'Issues strike when dispute resolved against tasker',
  },
  {
    name: 'trigger_push_notification',
    table: 'notifications',
    event: 'INSERT',
    description: 'Triggers push notification via edge function',
  },
];

export function useJobRuns(jobName?: string, limit: number = 50) {
  return useQuery({
    queryKey: ['job-runs', jobName, limit],
    queryFn: async () => {
      let query = supabase
        .from('job_runs')
        .select('*')
        .order('started_at', { ascending: false })
        .limit(limit);

      if (jobName) {
        query = query.eq('job_name', jobName);
      }

      const { data, error } = await query;

      if (error) throw error;
      return data as JobRun[];
    },
  });
}

export function useLatestJobRuns() {
  return useQuery({
    queryKey: ['latest-job-runs'],
    queryFn: async () => {
      // Get the latest run for each job
      const results: Record<string, JobRun> = {};
      
      for (const job of SCHEDULED_JOBS) {
        const { data, error } = await supabase
          .from('job_runs')
          .select('*')
          .eq('job_name', job.name)
          .order('started_at', { ascending: false })
          .limit(1)
          .single();

        if (!error && data) {
          results[job.name] = data as JobRun;
        }
      }

      return results;
    },
  });
}

export function useTriggerJob() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (functionName: string) => {
      const { data, error } = await supabase.functions.invoke(functionName);
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      // Invalidate job runs to refetch latest data
      queryClient.invalidateQueries({ queryKey: ['job-runs'] });
      queryClient.invalidateQueries({ queryKey: ['latest-job-runs'] });
    },
  });
}
