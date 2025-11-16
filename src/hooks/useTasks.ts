import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import type { Tables } from '@/integrations/supabase/types';

export type Task = Tables<'tasks'>;
export type TaskWithBids = Task & {
  bid_count?: number;
  accepted_bid?: {
    tasker_id: string;
    amount: number;
  } | null;
};

export const useTasks = (filters?: { status?: string; role?: 'client' | 'tasker' }) => {
  const [tasks, setTasks] = useState<TaskWithBids[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user, profile } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (!user) {
      setTasks([]);
      setLoading(false);
      return;
    }

    const fetchTasks = async () => {
      try {
        setLoading(true);
        let query = supabase.from('tasks').select(`
          *,
          bids!bids_task_id_tasks_fkey(count)
        `);

        // Filter by user role
        if (filters?.role === 'client' || profile?.role === 'client') {
          query = query.eq('client_id', user.id);
        } else if (filters?.role === 'tasker') {
          // For taskers, show open tasks or tasks assigned to them
          if (filters?.status === 'open') {
            query = query.eq('status', 'open');
          } else {
            // Show tasks where they have bids or are assigned
            query = query.or(`accepted_bid_id.in.(select id from bids where tasker_id = '${user.id}')`);
          }
        }

        // Filter by status
        if (filters?.status) {
          query = query.eq('status', filters.status);
        }

        query = query.order('created_at', { ascending: false });

        const { data, error } = await query;

        if (error) throw error;
        
        // Transform data to include bid count
        const tasksWithCounts = (data || []).map(task => ({
          ...task,
          bid_count: task.bids?.[0]?.count || 0,
        }));

        setTasks(tasksWithCounts);
        setError(null);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to fetch tasks';
        setError(message);
        console.error('Error fetching tasks:', err);
        toast({
          variant: 'destructive',
          title: 'Error',
          description: message,
        });
      } finally {
        setLoading(false);
      }
    };

    fetchTasks();
  }, [user, profile, filters?.status, filters?.role, toast]);

  return { tasks, loading, error };
};

export const useOpenTasks = () => {
  return useTasks({ status: 'open', role: 'tasker' });
};

export const useMyTasks = () => {
  const { profile } = useAuth();
  const role = profile?.role === 'admin' ? 'client' : (profile?.role || 'client');
  return useTasks({ role: role as 'client' | 'tasker' });
};
