import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export const useAdminPlatformSettings = () => {
  return useQuery({
    queryKey: ['admin-platform-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('*')
        .order('key', { ascending: true });

      if (error) throw error;
      
      // Convert to key-value object for easier access
      const settings: Record<string, any> = {};
      data?.forEach(setting => {
        settings[setting.key] = setting.value_json;
      });
      
      return { raw: data, settings };
    },
  });
};

export const useUpdatePlatformSetting = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      key, 
      value 
    }: { 
      key: string; 
      value: any;
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { error } = await supabase
        .from('platform_settings')
        .upsert({
          key,
          value_json: value,
          updated_by: user?.id,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'key' });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-platform-settings'] });
      toast.success('Setting updated');
    },
    onError: (error) => {
      toast.error('Failed to update setting: ' + error.message);
    },
  });
};

export const useAdminAuditLog = (filters?: {
  action?: string;
  entity_type?: string;
  admin_id?: string;
}) => {
  return useQuery({
    queryKey: ['admin-audit-log', filters],
    queryFn: async () => {
      let query = supabase
        .from('admin_audit')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (filters?.action) {
        query = query.eq('action', filters.action);
      }

      if (filters?.entity_type) {
        query = query.eq('entity_type', filters.entity_type);
      }

      if (filters?.admin_id) {
        query = query.eq('admin_id', filters.admin_id);
      }

      const { data, error } = await query;
      if (error) throw error;

      // Collect unique IDs to resolve
      const adminIds = new Set<string>();
      const userIds = new Set<string>();
      const taskIds = new Set<string>();
      const templateIds = new Set<string>();

      data?.forEach(log => {
        adminIds.add(log.admin_id);
        
        switch (log.entity_type) {
          case 'user':
          case 'kyc':
          case 'wallet':
          case 'strike':
            userIds.add(log.entity_id);
            break;
          case 'task':
          case 'dispute':
          case 'amendment':
          case 'escrow':
            taskIds.add(log.entity_id);
            break;
          case 'template':
            templateIds.add(log.entity_id);
            break;
        }
      });

      // Fetch admin profiles
      const { data: adminProfiles } = await supabase
        .from('profiles')
        .select('user_id, first_name, last_name')
        .in('user_id', Array.from(adminIds));

      // Fetch user profiles for user entities
      const { data: userProfiles } = userIds.size > 0 
        ? await supabase
            .from('profiles')
            .select('user_id, first_name, last_name')
            .in('user_id', Array.from(userIds))
        : { data: [] };

      // Fetch tasks for task entities
      const { data: tasks } = taskIds.size > 0
        ? await supabase
            .from('tasks')
            .select('id, title')
            .in('id', Array.from(taskIds))
        : { data: [] };

      // Fetch templates
      const { data: templates } = templateIds.size > 0
        ? await supabase
            .from('task_templates')
            .select('id, title')
            .in('id', Array.from(templateIds))
        : { data: [] };

      // Create lookup maps
      const adminMap = new Map<string, string>(
        adminProfiles?.map(p => [p.user_id, `${p.first_name || ''} ${p.last_name || ''}`.trim() || 'Admin'] as [string, string]) || []
      );
      const userMap = new Map<string, string>(
        userProfiles?.map(p => [p.user_id, `${p.first_name || ''} ${p.last_name || ''}`.trim() || 'User'] as [string, string]) || []
      );
      const taskMap = new Map<string, string>(
        tasks?.map(t => [t.id, t.title] as [string, string]) || []
      );
      const templateMap = new Map<string, string>(
        templates?.map(t => [t.id, t.title] as [string, string]) || []
      );

      // Enrich audit logs with names
      return data?.map(log => {
        let entityName: string | undefined;
        
        switch (log.entity_type) {
          case 'user':
          case 'kyc':
          case 'wallet':
          case 'strike':
            entityName = userMap.get(log.entity_id);
            break;
          case 'task':
          case 'dispute':
          case 'amendment':
          case 'escrow':
            entityName = taskMap.get(log.entity_id);
            break;
          case 'template':
            entityName = templateMap.get(log.entity_id);
            break;
        }

        return {
          ...log,
          admin_name: adminMap.get(log.admin_id) || 'Unknown',
          entity_name: entityName,
        };
      });
    },
  });
};

export const useLogAdminAction = () => {
  return useMutation({
    mutationFn: async ({ 
      action, 
      entity_type, 
      entity_id,
      diff_json
    }: { 
      action: string;
      entity_type: string;
      entity_id: string;
      diff_json?: any;
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { error } = await supabase
        .from('admin_audit')
        .insert({
          admin_id: user?.id!,
          action,
          entity_type,
          entity_id,
          diff_json,
        });

      if (error) throw error;
    },
  });
};

export const useAdminAnalytics = (period: 'week' | 'month' | 'year' = 'month') => {
  return useQuery({
    queryKey: ['admin-analytics', period],
    queryFn: async () => {
      const now = new Date();
      let startDate: Date;
      
      switch (period) {
        case 'week':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case 'month':
          startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          break;
        case 'year':
          startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
          break;
      }

      // Get task stats
      const { data: tasks } = await supabase
        .from('tasks')
        .select('id, status, created_at, budget')
        .gte('created_at', startDate.toISOString());

      // Get user registrations
      const { data: users } = await supabase
        .from('profiles')
        .select('id, role, created_at')
        .gte('created_at', startDate.toISOString());

      // Get wallet transactions (revenue)
      const { data: transactions } = await supabase
        .from('wallet_ledger')
        .select('id, type, amount, created_at')
        .gte('created_at', startDate.toISOString());

      // Get reviews
      const { data: reviews } = await supabase
        .from('reviews')
        .select('id, rating, created_at')
        .gte('created_at', startDate.toISOString());

      // Calculate metrics
      const totalTasks = tasks?.length || 0;
      const completedTasks = tasks?.filter(t => t.status === 'completed').length || 0;
      const totalRevenue = transactions?.filter(t => t.type === 'release').reduce((sum, t) => sum + t.amount, 0) || 0;
      const newUsers = users?.length || 0;
      const newTaskers = users?.filter(u => u.role === 'tasker').length || 0;
      const avgRating = reviews?.length ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0;

      // Group tasks by day for chart
      const tasksByDay: Record<string, number> = {};
      tasks?.forEach(task => {
        const day = task.created_at.split('T')[0];
        tasksByDay[day] = (tasksByDay[day] || 0) + 1;
      });

      // Group users by day for chart
      const usersByDay: Record<string, number> = {};
      users?.forEach(user => {
        const day = user.created_at.split('T')[0];
        usersByDay[day] = (usersByDay[day] || 0) + 1;
      });

      return {
        totalTasks,
        completedTasks,
        completionRate: totalTasks ? (completedTasks / totalTasks * 100).toFixed(1) : 0,
        totalRevenue,
        newUsers,
        newTaskers,
        avgRating: avgRating.toFixed(1),
        reviewCount: reviews?.length || 0,
        tasksByDay,
        usersByDay,
        tasks,
        users,
        transactions,
      };
    },
  });
};
