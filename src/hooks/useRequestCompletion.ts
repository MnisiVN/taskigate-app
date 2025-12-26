import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { queryKeys } from "@/lib/queryKeys";

export const useRequestCompletion = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: async ({ taskId, evidence }: { taskId: string; evidence: any[] }) => {
      // Call the edge function with the evidence to handle everything atomically
      const { data, error } = await supabase.functions.invoke('request-completion', {
        body: { 
          taskId,
          evidence 
        },
      });

      if (error) throw error;
      if (!data.success) throw new Error(data.error || 'Failed to request completion');
      
      return { ...data, taskId };
    },
    onMutate: async ({ taskId }) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: queryKeys.tasks.detail(taskId) });
      await queryClient.cancelQueries({ queryKey: queryKeys.tasks.myTasks() });

      // Snapshot previous values
      const previousTask = queryClient.getQueryData(queryKeys.tasks.detail(taskId));
      const previousMyTasks = queryClient.getQueryData(queryKeys.tasks.myTasks());

      // Optimistically update task status to 'awaiting_review'
      queryClient.setQueryData(queryKeys.tasks.detail(taskId), (old: any) => {
        if (!old) return old;
        return {
          ...old,
          status: 'awaiting_review',
          review_deadline: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours from now
        };
      });

      // Optimistically update in my-tasks list
      queryClient.setQueryData(queryKeys.tasks.myTasks(), (old: any) => {
        if (!old) return old;
        
        const updateTaskInList = (tasks: any[]) => 
          tasks.map(task => 
            task.id === taskId 
              ? { 
                  ...task, 
                  status: 'awaiting_review',
                  review_deadline: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
                }
              : task
          );

        return {
          ...old,
          all: updateTaskInList(old.all || []),
          assigned: updateTaskInList(old.assigned || []),
          taskerActiveWork: (old.taskerActiveWork || []).filter((t: any) => t.id !== taskId),
          taskerAwaitingApproval: [...(old.taskerAwaitingApproval || []), 
            ...(old.taskerActiveWork || []).filter((t: any) => t.id === taskId).map((t: any) => ({
              ...t,
              status: 'awaiting_review',
              review_deadline: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
            }))
          ],
          clientInProgress: (old.clientInProgress || []).filter((t: any) => t.id !== taskId),
          clientApproveCompletion: [...(old.clientApproveCompletion || []), 
            ...(old.clientInProgress || []).filter((t: any) => t.id === taskId).map((t: any) => ({
              ...t,
              status: 'awaiting_review',
              review_deadline: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
            }))
          ],
        };
      });

      return { previousTask, previousMyTasks };
    },
    onSuccess: async (data) => {
      const taskId = data.taskId;
      
      // Await refetches to ensure immediate UI updates
      await Promise.all([
        queryClient.refetchQueries({ queryKey: queryKeys.tasks.detail(taskId) }),
        queryClient.refetchQueries({ queryKey: queryKeys.tasks.detailLegacy(taskId) }),
        queryClient.refetchQueries({ queryKey: queryKeys.tasks.myTasks() }),
        queryClient.refetchQueries({ queryKey: queryKeys.bids.byTask(taskId) }),
        queryClient.refetchQueries({ queryKey: queryKeys.badge.pendingActions() }),
      ]);
      
      // Navigate to "complete" tab
      navigate('/my-tasks?tab=tasker-active');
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
    },
  });
};
