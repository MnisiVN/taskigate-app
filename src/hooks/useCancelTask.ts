import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const useCancelTask = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ taskId, reason }: { taskId: string; reason: string }) => {
      const { data, error } = await supabase.functions.invoke('cancel-task', {
        body: { taskId, reason },
      });

      if (error) throw error;
      if (!data.success) throw new Error(data.error || 'Failed to cancel task');
      
      return data;
    },
    onMutate: async ({ taskId }) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['tasks', taskId] });
      await queryClient.cancelQueries({ queryKey: ['my-tasks'] });
      await queryClient.cancelQueries({ queryKey: ['escrow', taskId] });

      // Snapshot previous values
      const previousTask = queryClient.getQueryData(['tasks', taskId]);
      const previousMyTasks = queryClient.getQueryData(['my-tasks']);
      const previousEscrow = queryClient.getQueryData(['escrow', taskId]);

      // Optimistically update task status to 'cancelled'
      queryClient.setQueryData(['tasks', taskId], (old: any) => {
        if (!old) return old;
        return {
          ...old,
          status: 'cancelled',
          cancelled_at: new Date().toISOString(),
        };
      });

      // Optimistically update in my-tasks list
      queryClient.setQueryData(['my-tasks'], (old: any) => {
        if (!old) return old;
        
        // Remove from all active lists
        return {
          ...old,
          all: (old.all || []).filter((t: any) => t.id !== taskId),
          posted: (old.posted || []).filter((t: any) => t.id !== taskId),
          clientReviewBids: (old.clientReviewBids || []).filter((t: any) => t.id !== taskId),
          clientPendingPayment: (old.clientPendingPayment || []).filter((t: any) => t.id !== taskId),
          clientAwaitingStart: (old.clientAwaitingStart || []).filter((t: any) => t.id !== taskId),
          clientOpen: (old.clientOpen || []).filter((t: any) => t.id !== taskId),
        };
      });

      // Show immediate feedback
      toast.success("Cancelling task...", { duration: 1500 });

      return { previousTask, previousMyTasks, previousEscrow };
    },
    onSuccess: async (data, variables) => {
      const taskId = variables.taskId;
      
      toast.success("Task cancelled successfully", {
        description: "The task has been removed from your list.",
      });
      
      await Promise.all([
        queryClient.refetchQueries({ queryKey: ['tasks', taskId] }),
        queryClient.refetchQueries({ queryKey: ['my-tasks'] }),
        queryClient.refetchQueries({ queryKey: ['escrow', taskId] }),
      ]);
    },
    onError: (error: Error, variables, context: any) => {
      // Rollback to previous values on error
      const taskId = variables.taskId;
      
      if (context?.previousTask) {
        queryClient.setQueryData(['tasks', taskId], context.previousTask);
      }
      if (context?.previousMyTasks) {
        queryClient.setQueryData(['my-tasks'], context.previousMyTasks);
      }
      if (context?.previousEscrow) {
        queryClient.setQueryData(['escrow', taskId], context.previousEscrow);
      }
      const errorMsg = error?.message?.toLowerCase() || '';
      let description = "We couldn't cancel this task. Please try again.";
      
      if (errorMsg.includes('started') || errorMsg.includes('in progress')) {
        description = "Tasks cannot be cancelled after work has started. Please use the dispute process instead.";
      } else if (errorMsg.includes('permission') || errorMsg.includes('auth')) {
        description = "You don't have permission to cancel this task.";
      }
      
      toast.error("Couldn't cancel task", {
        description,
      });
    },
  });
};
