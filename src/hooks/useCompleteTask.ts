import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const useCompleteTask = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: async (taskId: string) => {
      // Start the completion process
      const { data, error } = await supabase.functions.invoke('complete-task', {
        body: { taskId },
      });

      if (error) throw error;
      if (!data.success) throw new Error(data.error || 'Failed to complete task');
      
      // Return immediately - webhook will update status
      // Real-time subscriptions will update UI automatically
      return data;
    },
    onMutate: async (taskId) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['tasks', taskId] });
      await queryClient.cancelQueries({ queryKey: ['my-tasks'] });
      await queryClient.cancelQueries({ queryKey: ['escrow', taskId] });

      // Snapshot previous values
      const previousTask = queryClient.getQueryData(['tasks', taskId]);
      const previousMyTasks = queryClient.getQueryData(['my-tasks']);
      const previousEscrow = queryClient.getQueryData(['escrow', taskId]);

      // Optimistically update task status to 'completed' and escrow to 'released'
      queryClient.setQueryData(['tasks', taskId], (old: any) => {
        if (!old) return old;
        return {
          ...old,
          status: 'completed',
          completed_at: new Date().toISOString(),
        };
      });

      queryClient.setQueryData(['escrow', taskId], (old: any) => {
        if (!old) return old;
        return {
          ...old,
          status: 'released',
        };
      });

      // Optimistically update in my-tasks list
      queryClient.setQueryData(['my-tasks'], (old: any) => {
        if (!old) return old;
        
        const updateTaskInList = (tasks: any[]) => 
          tasks.map(task => 
            task.id === taskId 
              ? { ...task, status: 'completed', completed_at: new Date().toISOString() }
              : task
          );

        return {
          ...old,
          all: updateTaskInList(old.all || []),
          assigned: updateTaskInList(old.assigned || []),
          taskerActiveWork: (old.taskerActiveWork || []).filter((t: any) => t.id !== taskId),
          taskerCompleted: [...(old.taskerCompleted || []), 
            ...(old.taskerActiveWork || []).filter((t: any) => t.id === taskId).map((t: any) => ({
              ...t,
              status: 'completed',
              completed_at: new Date().toISOString(),
            }))
          ],
          clientApproveCompletion: (old.clientApproveCompletion || []).filter((t: any) => t.id !== taskId),
          clientCompleted: [...(old.clientCompleted || []), 
            ...(old.clientApproveCompletion || []).filter((t: any) => t.id === taskId).map((t: any) => ({
              ...t,
              status: 'completed',
              completed_at: new Date().toISOString(),
            }))
          ],
        };
      });

      return { previousTask, previousMyTasks, previousEscrow };
    },
    onSuccess: async (data, taskId) => {
      // Refetch to ensure consistency with server (my-tasks will refresh on navigation)
      await Promise.all([
        queryClient.refetchQueries({ queryKey: ['tasks', taskId] }),
        queryClient.refetchQueries({ queryKey: ['task-details', taskId] }),
        queryClient.refetchQueries({ queryKey: ['bids', taskId] }),
        queryClient.refetchQueries({ queryKey: ['escrow', taskId] }),
      ]);

      // Navigate to completed tab with review param to trigger review sheet
      navigate(`/my-tasks?tab=completed&review=${taskId}`);
    },
    onError: async (error: Error, taskId: string, context: any) => {
      // Rollback to previous values on error
      if (context?.previousTask) {
        queryClient.setQueryData(['tasks', taskId], context.previousTask);
      }
      if (context?.previousMyTasks) {
        queryClient.setQueryData(['my-tasks'], context.previousMyTasks);
      }
      if (context?.previousEscrow) {
        queryClient.setQueryData(['escrow', taskId], context.previousEscrow);
      }

      // Fallback: sync from TradeSafe (covers webhook delays/misses)
      try {
        await supabase.functions.invoke('check-escrow-status', { body: { taskId } });
        await Promise.all([
          queryClient.refetchQueries({ queryKey: ['tasks', taskId] }),
          queryClient.refetchQueries({ queryKey: ['task-details', taskId] }),
          queryClient.refetchQueries({ queryKey: ['escrow', taskId] }),
          queryClient.refetchQueries({ queryKey: ['my-tasks'] }),
        ]);

        const task = queryClient.getQueryData(['tasks', taskId]) as any;
        if (task?.status === 'completed') {
          toast.success('Payment was already released. Status synced.');
          navigate(`/my-tasks?tab=completed&review=${taskId}`);
          return;
        }
      } catch {
        // ignore; we'll show normal error below
      }

      const errorMsg = error?.message?.toLowerCase() || '';
      let description = "We couldn't release the funds. Please try again.";

      if (errorMsg.includes('cannot accept')) {
        description = 'This payment may already be released. We attempted to sync your status.';
      } else if (errorMsg.includes('window') || errorMsg.includes('24')) {
        description = "Please wait for the 24-hour dispute window to pass before completing.";
      } else if (errorMsg.includes('payment') || errorMsg.includes('escrow')) {
        description = "Payment processing issue. Please contact support for assistance.";
      } else if (errorMsg.includes('permission') || errorMsg.includes('auth')) {
        description = "You don't have permission to complete this task.";
      }

      toast.error("Couldn't complete task", {
        description,
      });
    },
  });
};
