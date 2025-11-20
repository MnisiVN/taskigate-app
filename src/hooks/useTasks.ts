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
        
        // Filter by user role
        if (filters?.role === 'client' || profile?.role === 'client') {
          // Client: fetch their own tasks
          let query = supabase.from('tasks').select(`
            *,
            bids!bids_task_id_tasks_fkey(count)
          `).eq('client_id', user.id);

          // Filter by status if provided
          if (filters?.status) {
            query = query.eq('status', filters.status);
          }

          query = query.order('created_at', { ascending: false });
          const { data, error } = await query;

          if (error) throw error;
          
          const tasksWithCounts = (data || []).map(task => ({
            ...task,
            bid_count: task.bids?.[0]?.count || 0,
          }));

          setTasks(tasksWithCounts);
        } else if (filters?.role === 'tasker') {
          // Tasker: show open tasks or their assigned tasks
          if (filters?.status === 'open') {
            // Show all open tasks
            const { data, error } = await supabase
              .from('tasks')
              .select(`
                *,
                bids!bids_task_id_tasks_fkey(count)
              `)
              .eq('status', 'open')
              .order('created_at', { ascending: false });

            if (error) throw error;
            
            const tasksWithCounts = (data || []).map(task => ({
              ...task,
              bid_count: task.bids?.[0]?.count || 0,
            }));

            // Fetch subcategory names
            const slugs = [...new Set(tasksWithCounts
              .map(t => t.category_slug || t.category)
              .filter(Boolean)
            )];
            
            console.log('🔍 Task slugs to fetch:', slugs);
            
            let subcategoryMap = new Map<string, string>();
            if (slugs.length > 0) {
              const { data: subcategories, error: subError } = await supabase
                .from('service_subcategories')
                .select('slug, name')
                .in('slug', slugs);

              console.log('✅ Fetched subcategories:', subcategories);
              console.log('❌ Subcategory fetch error:', subError);

              subcategories?.forEach(sub => {
                subcategoryMap.set(sub.slug, sub.name);
              });
            }

            console.log('📋 Subcategory map:', Object.fromEntries(subcategoryMap));

            // Add subcategory names to tasks
            const tasksWithNames = tasksWithCounts.map(task => {
              const slugKey = task.category_slug || task.category;
              const name = subcategoryMap.get(slugKey) || task.category || '';
              console.log(`Task "${task.title}" slug: "${slugKey}" -> name: "${name}"`);
              return {
                ...task,
                service_subcategories: slugKey ? { name } : null
              };
            });

            setTasks(tasksWithNames);
          } else {
            // Show tasks where they have accepted bids
            // First, get their accepted bids
            const { data: acceptedBids, error: bidsError } = await supabase
              .from('bids')
              .select('id, task_id')
              .eq('tasker_id', user.id)
              .eq('status', 'accepted');

            if (bidsError) throw bidsError;

            if (!acceptedBids || acceptedBids.length === 0) {
              setTasks([]);
            } else {
              const taskIds = acceptedBids.map(bid => bid.task_id);
              
              // Fetch tasks with those IDs
              let query = supabase
                .from('tasks')
                .select(`
                  *,
                  bids!bids_task_id_tasks_fkey(count)
                `)
                .in('id', taskIds);

              // Filter by status if provided
              if (filters?.status) {
                query = query.eq('status', filters.status);
              }

              query = query.order('created_at', { ascending: false });
              const { data, error } = await query;

              if (error) throw error;
              
              const tasksWithCounts = (data || []).map(task => ({
                ...task,
                bid_count: task.bids?.[0]?.count || 0,
              }));

              setTasks(tasksWithCounts);
            }
          }
        }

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
