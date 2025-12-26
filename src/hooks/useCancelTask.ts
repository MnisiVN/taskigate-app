import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { queryKeys } from "@/lib/queryKeys";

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
      await queryClient.cancelQueries({ queryKey: queryKeys.tasks.detail(taskId) });
      await queryClient.cancelQueries({ queryKey: queryKeys.tasks.myTasks() });
      await queryClient.cancelQueries({ queryKey: queryKeys.escrow.byTask(taskId) });

      // Snapshot previous values
      const previousTask = queryClient.getQueryData(queryKeys.tasks.detail(taskId));
      const previousMyTasks = queryClient.getQueryData(queryKeys.tasks.myTasks());
      const previousEscrow = queryClient.getQueryData(queryKeys.escrow.byTask(taskId));

      // Optimistically update task status to 'cancelled'
      queryClient.setQueryData(queryKeys.tasks.detail(taskId), (old: any) => {
        if (!old) return old;
        return {
          ...old,
          status: 'cancelled',
          cancelled_at: new Date().toISOString(),
        };
      });

      // Optimistically update in my-tasks list
      queryClient.setQueryData(queryKeys.tasks.myTasks(), (old: any) => {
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
        queryClient.refetchQueries({ queryKey: queryKeys.tasks.detail(taskId) }),
        queryClient.refetchQueries({ queryKey: queryKeys.tasks.myTasks() }),
        queryClient.refetchQueries({ queryKey: queryKeys.escrow.byTask(taskId) }),
      ]);
    },
    onError: (error: Error, variables, context: any) => {
      // Rollback to previous values on error
      const taskId = variables.taskId;
      
      if (context?.previousTask) {
        queryClient.setQueryData(queryKeys.tasks.detail(taskId), context.previousTask);
      }
      if (context?.previousMyTasks) {
        queryClient.setQueryData(queryKeys.tasks.myTasks(), context.previousMyTasks);
      }
      if (context?.previousEscrow) {
        queryClient.setQueryData(queryKeys.escrow.byTask(taskId), context.previousEscrow);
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
