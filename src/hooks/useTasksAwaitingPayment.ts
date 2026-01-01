import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface TaskAwaitingPayment {
  id: string;
  title: string;
  budget: number;
  category_slug: string | null;
  created_at: string;
  escrow_status: string;
  tasker_first_name: string | null;
  tasker_avatar_url: string | null;
}

export const useTasksAwaitingPayment = (userId: string | undefined, limit: number = 5) => {
  return useQuery({
    queryKey: ['tasks-awaiting-payment', userId, limit],
    queryFn: async () => {
      if (!userId) return [];

      // Get tasks that are awaiting payment (assigned_not_funded or legacy assigned/in_escrow)
      const { data: tasks, error: tasksError } = await supabase
        .from('tasks')
        .select(`
          id,
          title,
          budget,
          category_slug,
          created_at,
          accepted_bid_id,
          status,
          bids!fk_tasks_accepted_bid (
            tasker_id,
            profiles:tasker_id (
              first_name,
              avatar_url
            )
          )
        `)
        .eq('client_id', userId)
        .in('status', ['assigned_not_funded', 'assigned', 'in_escrow'])
        .order('created_at', { ascending: false })
        .limit(limit);

      if (tasksError) throw tasksError;
      if (!tasks || tasks.length === 0) return [];

      // Get escrow statuses for these tasks
      const taskIds = tasks.map(t => t.id);
      const { data: escrows, error: escrowError } = await supabase
        .from('escrows')
        .select('ref_id, status')
        .eq('ref_type', 'task')
        .in('ref_id', taskIds);

      if (escrowError) throw escrowError;

      const escrowMap = new Map(escrows?.map(e => [e.ref_id, e.status]) || []);

      const awaitingPayment: TaskAwaitingPayment[] = tasks
        .filter(task => {
          // Include if task is assigned_not_funded
          if (task.status === 'assigned_not_funded') return true;
          // For legacy statuses, check escrow status
          const escrowStatus = escrowMap.get(task.id);
          return escrowStatus === 'pending_deposit' || !escrowStatus;
        })
        .map(task => {
          const bid = task.bids as any;
          const taskerProfile = bid?.profiles;
          return {
            id: task.id,
            title: task.title,
            budget: task.budget,
            category_slug: task.category_slug,
            created_at: task.created_at,
            escrow_status: escrowMap.get(task.id) || 'pending_deposit',
            tasker_first_name: taskerProfile?.first_name || null,
            tasker_avatar_url: taskerProfile?.avatar_url || null,
          };
        });

      return awaitingPayment;
    },
    enabled: !!userId,
    staleTime: 1000 * 60 * 2,
  });
};
