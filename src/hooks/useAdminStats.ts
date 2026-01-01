import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface AdminStats {
  totalUsers: number;
  totalClients: number;
  totalTaskers: number;
  pendingKYC: number;
  openTasks: number;
  inProgressTasks: number;
  completedTasks: number;
  openDisputes: number;
  pendingAmendments: number;
  activeStrikes: number;
  pendingEscrows: number;
  totalEscrowValue: number;
  pendingReferrals: number;
}

export const useAdminStats = () => {
  return useQuery({
    queryKey: ['admin-stats'],
    queryFn: async (): Promise<AdminStats> => {
      // Fetch all stats in parallel
      const [
        usersResult,
        kycResult,
        tasksResult,
        disputesResult,
        amendmentsResult,
        strikesResult,
        escrowsResult,
        referralsResult,
      ] = await Promise.all([
        // Users count by role
        supabase.from('profiles').select('role', { count: 'exact' }),
        // Pending KYC
        supabase.from('kyc_documents').select('id', { count: 'exact' }).eq('status', 'pending'),
        // Tasks by status
        supabase.from('tasks').select('status', { count: 'exact' }),
        // Open disputes
        supabase.from('disputes').select('id', { count: 'exact' }).eq('status', 'open'),
        // Pending amendments
        supabase.from('amendments').select('id', { count: 'exact' }).eq('status', 'pending'),
        // Active strikes
        supabase.from('strikes').select('id', { count: 'exact' }).is('revoked_at', null),
        // Escrows
        supabase.from('escrows').select('status, amount'),
        // Pending referrals
        supabase.from('referrals').select('id', { count: 'exact' }).eq('status', 'pending'),
      ]);

      // Count users by role
      const users = usersResult.data || [];
      const totalUsers = users.length;
      const totalClients = users.filter(u => u.role === 'client').length;
      const totalTaskers = users.filter(u => u.role === 'tasker').length;

      // Count tasks by status
      const tasks = tasksResult.data || [];
      const openTasks = tasks.filter(t => t.status === 'open').length;
      const inProgressTasks = tasks.filter(t => 
        ['in_progress', 'assigned_funded', 'assigned_not_funded', 'assigned', 'funded', 'in_escrow'].includes(t.status)
      ).length;
      const completedTasks = tasks.filter(t => t.status === 'completed').length;

      // Calculate escrow stats
      const escrows = escrowsResult.data || [];
      const pendingEscrows = escrows.filter(e => 
        ['pending_deposit', 'escrow_funded', 'in_progress', 'started'].includes(e.status)
      ).length;
      const totalEscrowValue = escrows
        .filter(e => ['escrow_funded', 'in_progress', 'started', 'releasable'].includes(e.status))
        .reduce((sum, e) => sum + Number(e.amount), 0);

      return {
        totalUsers,
        totalClients,
        totalTaskers,
        pendingKYC: kycResult.count || 0,
        openTasks,
        inProgressTasks,
        completedTasks,
        openDisputes: disputesResult.count || 0,
        pendingAmendments: amendmentsResult.count || 0,
        activeStrikes: strikesResult.count || 0,
        pendingEscrows,
        totalEscrowValue,
        pendingReferrals: referralsResult.count || 0,
      };
    },
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // Refresh every minute
  });
};

export const useRecentActivity = () => {
  return useQuery({
    queryKey: ['admin-recent-activity'],
    queryFn: async () => {
      const [tasks, disputes, kyc] = await Promise.all([
        supabase
          .from('tasks')
          .select('id, title, status, created_at')
          .order('created_at', { ascending: false })
          .limit(5),
        supabase
          .from('disputes')
          .select('id, reason, status, created_at')
          .order('created_at', { ascending: false })
          .limit(5),
        supabase
          .from('kyc_documents')
          .select('id, document_type, status, created_at')
          .order('created_at', { ascending: false })
          .limit(5),
      ]);

      return {
        recentTasks: tasks.data || [],
        recentDisputes: disputes.data || [],
        recentKYC: kyc.data || [],
      };
    },
    staleTime: 30 * 1000,
  });
};

export const useTaskTrends = (days: number = 30) => {
  return useQuery({
    queryKey: ['admin-task-trends', days],
    queryFn: async () => {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      const { data } = await supabase
        .from('tasks')
        .select('created_at, status')
        .gte('created_at', startDate.toISOString());

      // Group by date
      const byDate = new Map<string, { created: number; completed: number }>();
      
      (data || []).forEach(task => {
        const date = new Date(task.created_at).toISOString().split('T')[0];
        const existing = byDate.get(date) || { created: 0, completed: 0 };
        existing.created++;
        if (task.status === 'completed') existing.completed++;
        byDate.set(date, existing);
      });

      return Array.from(byDate.entries())
        .map(([date, counts]) => ({ date, ...counts }))
        .sort((a, b) => a.date.localeCompare(b.date));
    },
    staleTime: 5 * 60 * 1000,
  });
};

export const useCategoryDistribution = () => {
  return useQuery({
    queryKey: ['admin-category-distribution'],
    queryFn: async () => {
      const { data } = await supabase
        .from('tasks')
        .select('category');

      const distribution = new Map<string, number>();
      (data || []).forEach(task => {
        const cat = task.category || 'Uncategorized';
        distribution.set(cat, (distribution.get(cat) || 0) + 1);
      });

      return Array.from(distribution.entries())
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 10);
    },
    staleTime: 5 * 60 * 1000,
  });
};
