import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { queryKeys } from "@/lib/queryKeys";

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
      await queryClient.cancelQueries({ queryKey: queryKeys.tasks.detail(taskId) });
      await queryClient.cancelQueries({ queryKey: queryKeys.tasks.myTasks() });
      await queryClient.cancelQueries({ queryKey: queryKeys.escrow.byTask(taskId) });

      // Snapshot previous values
      const previousTask = queryClient.getQueryData(queryKeys.tasks.detail(taskId));
      const previousMyTasks = queryClient.getQueryData(queryKeys.tasks.myTasks());
      const previousEscrow = queryClient.getQueryData(queryKeys.escrow.byTask(taskId));

      // Optimistically update task status to 'completed' and escrow to 'released'
      queryClient.setQueryData(queryKeys.tasks.detail(taskId), (old: any) => {
        if (!old) return old;
        return {
          ...old,
          status: 'completed',
          completed_at: new Date().toISOString(),
        };
      });

      queryClient.setQueryData(queryKeys.escrow.byTask(taskId), (old: any) => {
        if (!old) return old;
        return {
          ...old,
          status: 'released',
        };
      });

      // Optimistically update in my-tasks list
      queryClient.setQueryData(queryKeys.tasks.myTasks(), (old: any) => {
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
        queryClient.refetchQueries({ queryKey: queryKeys.tasks.detail(taskId) }),
        queryClient.refetchQueries({ queryKey: queryKeys.tasks.detailLegacy(taskId) }),
        queryClient.refetchQueries({ queryKey: queryKeys.bids.byTask(taskId) }),
        queryClient.refetchQueries({ queryKey: queryKeys.escrow.byTask(taskId) }),
      ]);

      // Navigate to completed tab with review param to trigger review sheet
      navigate(`/my-tasks?tab=completed&review=${taskId}`);
    },
    onError: (error: Error, taskId: string, context: any) => {
      // Rollback to previous values on error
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
      let description = "We couldn't release the funds. Please try again.";
      
      if (errorMsg.includes('window') || errorMsg.includes('24')) {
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
