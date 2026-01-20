import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import type { Tables, Database } from '@/integrations/supabase/types';
import { CACHE_TASK } from '@/lib/cacheConfig';

const TASK_SELECT = `
  *,
  bids:bids!bids_task_id_tasks_fkey(id),
  accepted_bid: bids!fk_tasks_accepted_bid(
    tasker_id,
    amount
  ),
  service_subcategories!tasks_category_slug_fkey(name)
`;

export type Task = Tables<'tasks'>;
export type TaskWithBids = Task & {
  bid_count?: number;
  accepted_bid?: {
    tasker_id: string;
    amount: number;
  } | null;
};

export const useTasks = (filters?: { status?: string; role?: 'client' | 'tasker' }) => {
  const { user, profile } = useAuth();

  const effectiveRole = filters?.role || (profile?.role === 'admin' ? 'client' : profile?.role) || 'client';

  const {
    data: tasks = [],
    isLoading: loading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['tasks', { userId: user?.id, role: effectiveRole, status: filters?.status }],
    queryFn: async (): Promise<TaskWithBids[]> => {
      if (!user) return [];

      // Client: fetch their own tasks
      if (effectiveRole === 'client') {
        let query = supabase
          .from('tasks')
          .select(TASK_SELECT)
          .eq('client_id', user.id);

        if (filters?.status) {
          query = query.eq('status', filters.status as Database['public']['Enums']['task_status']);
        }

        query = query.order('created_at', { ascending: false });
        const { data, error } = await query;

        if (error) throw error;

        return (data || []).map(task => ({
          ...task,
          bid_count: Array.isArray(task.bids) ? task.bids.length : 0,
        }));
      }

      // Tasker: show tasks based on status filter
      if (effectiveRole === 'tasker') {
        if (filters?.status) {
          // Show tasks with specific status
          const { data, error } = await supabase
            .from('tasks')
            .select(TASK_SELECT)
            .eq('status', filters.status as Database['public']['Enums']['task_status'])
            .order('created_at', { ascending: false });

          if (error) throw error;

          return (data || []).map(task => ({
            ...task,
            bid_count: Array.isArray(task.bids) ? task.bids.length : 0,
          }));
        }

        // Show all tasks regardless of status
        const { data, error } = await supabase
          .from('tasks')
          .select(TASK_SELECT)
          .order('created_at', { ascending: false });

        if (error) throw error;

        return (data || []).map(task => ({
          ...task,
          bid_count: Array.isArray(task.bids) ? task.bids.length : 0,
        }));
      }

      return [];
    },
    enabled: !!user,
    ...CACHE_TASK,
  });

  const error = queryError ? (queryError instanceof Error ? queryError.message : 'Failed to fetch tasks') : null;

  return { 
    tasks, 
    loading, 
    error, 
    refetch: () => refetch() 
  };
};

export const useOpenTasks = () => {
  return useTasks({ status: 'open', role: 'tasker' });
};

export const useMyTasks = () => {
  const { profile } = useAuth();
  const role = profile?.role === 'admin' ? 'client' : (profile?.role || 'client');
  return useTasks({ role: role as 'client' | 'tasker' });
};
