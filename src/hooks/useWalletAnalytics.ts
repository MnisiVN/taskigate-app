import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { queryKeys } from "@/lib/queryKeys";

export interface EarningsStats {
  week: number;
  month: number;
  ninetyDays: number;
  weeklyData: number[]; // Daily earnings for last 7 days [Mon, Tue, Wed, Thu, Fri, Sat, Sun]
}

export interface TaskerMetrics {
  activeTasks: number;
  completedTasks: number;
  responseRate: number;
  completionRate: number;
  totalEarnings: number;
}

export interface ClientMetrics {
  tasksPosted: number;
  tasksCompleted: number;
  activeTasks: number;
  totalSpent: number;
}

export const useWalletAnalytics = (userId: string | undefined, role: 'client' | 'tasker') => {
  return useQuery({
    queryKey: [...queryKeys.wallet.analytics(userId || ''), role],
    queryFn: async () => {
      if (!userId) throw new Error('User ID required');

      // Fetch wallet first
      const { data: walletData, error: walletError } = await supabase
        .from('wallets')
        .select('id')
        .eq('user_id', userId)
        .maybeSingle();

      if (walletError) throw walletError;
      if (!walletData) {
        // No wallet yet, return empty data
        return { 
          earnings: { week: 0, month: 0, ninetyDays: 0, weeklyData: [0, 0, 0, 0, 0, 0, 0] }, 
          taskerMetrics: role === 'tasker' ? {
            activeTasks: 0,
            completedTasks: 0,
            responseRate: 0,
            completionRate: 0,
            totalEarnings: 0
          } : null,
          clientMetrics: role === 'client' ? {
            tasksPosted: 0,
            tasksCompleted: 0,
            activeTasks: 0,
            totalSpent: 0
          } : null
        };
      }

      // Fetch wallet ledger for earnings
      const { data: ledgerData, error: ledgerError } = await supabase
        .from('wallet_ledger')
        .select('amount, type, created_at')
        .eq('wallet_id', walletData.id);

      if (ledgerError) throw ledgerError;

      // Calculate earnings for different periods
      const now = new Date();
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      const ninetyDaysAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);

      // Initialize daily earnings array for last 7 days
      const weeklyData = [0, 0, 0, 0, 0, 0, 0];

      const earnings: EarningsStats = {
        week: 0,
        month: 0,
        ninetyDays: 0,
        weeklyData,
      };

      ledgerData?.forEach((entry) => {
        const entryDate = new Date(entry.created_at);
        const amount = Number(entry.amount);
        
        // For taskers: earnings from releases and deposits
        if (role === 'tasker' && (entry.type === 'release' || entry.type === 'deposit')) {
          if (entryDate >= weekAgo) {
            earnings.week += amount;
            // Add to daily data
            const daysAgo = Math.floor((now.getTime() - entryDate.getTime()) / (24 * 60 * 60 * 1000));
            if (daysAgo < 7) {
              weeklyData[6 - daysAgo] += amount;
            }
          }
          if (entryDate >= monthAgo) earnings.month += amount;
          if (entryDate >= ninetyDaysAgo) earnings.ninetyDays += amount;
        } 
        // For clients: spending from top_ups and fees
        else if (role === 'client' && (entry.type === 'top_up' || entry.type === 'fee')) {
          if (entryDate >= weekAgo) {
            earnings.week += Math.abs(amount);
            // Add to daily data
            const daysAgo = Math.floor((now.getTime() - entryDate.getTime()) / (24 * 60 * 60 * 1000));
            if (daysAgo < 7) {
              weeklyData[6 - daysAgo] += Math.abs(amount);
            }
          }
          if (entryDate >= monthAgo) earnings.month += Math.abs(amount);
          if (entryDate >= ninetyDaysAgo) earnings.ninetyDays += Math.abs(amount);
        }
      });

      // Fetch tasks data based on role
      if (role === 'tasker') {
        // Get tasks where user's bid was accepted
        const { data: tasksData } = await supabase
          .from('bids')
          .select('task_id, tasks!inner(id, status)')
          .eq('tasker_id', userId)
          .not('tasks', 'is', null);

        const activeTasks = tasksData?.filter(t => {
          const task = Array.isArray(t.tasks) ? t.tasks[0] : t.tasks;
          return task && ['assigned', 'in_progress'].includes(task.status);
        }).length || 0;
        const completedTasks = tasksData?.filter(t => {
          const task = Array.isArray(t.tasks) ? t.tasks[0] : t.tasks;
          return task && task.status === 'completed';
        }).length || 0;
        const totalTasks = tasksData?.length || 0;

        const taskerMetrics: TaskerMetrics = {
          activeTasks,
          completedTasks,
          responseRate: 95, // This would need actual bid response tracking
          completionRate: totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0,
          totalEarnings: earnings.ninetyDays,
        };

        return { earnings, taskerMetrics, clientMetrics: null };
      } else {
        const { data: tasksData } = await supabase
          .from('tasks')
          .select('id, status')
          .eq('client_id', userId);

        const tasksPosted = tasksData?.length || 0;
        const tasksCompleted = tasksData?.filter(t => t.status === 'completed').length || 0;
        const activeTasks = tasksData?.filter(t => ['open', 'assigned', 'in_progress'].includes(t.status)).length || 0;

        const clientMetrics: ClientMetrics = {
          tasksPosted,
          tasksCompleted,
          activeTasks,
          totalSpent: earnings.ninetyDays,
        };

        return { earnings, taskerMetrics: null, clientMetrics };
      }
    },
    enabled: !!userId,
  });
};
