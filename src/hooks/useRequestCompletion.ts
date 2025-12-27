import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";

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
      await queryClient.cancelQueries({ queryKey: ['tasks', taskId] });
      await queryClient.cancelQueries({ queryKey: ['my-tasks'] });

      // Snapshot previous values
      const previousTask = queryClient.getQueryData(['tasks', taskId]);
      const previousMyTasks = queryClient.getQueryData(['my-tasks']);

      // Optimistically update task status to 'awaiting_review'
      queryClient.setQueryData(['tasks', taskId], (old: any) => {
        if (!old) return old;
        return {
          ...old,
          status: 'awaiting_review',
          review_deadline: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours from now
        };
      });

      // Optimistically update in my-tasks list
      queryClient.setQueryData(['my-tasks'], (old: any) => {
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
        queryClient.refetchQueries({ queryKey: ['tasks', taskId] }),
        queryClient.refetchQueries({ queryKey: ['task-details', taskId] }),
        queryClient.refetchQueries({ queryKey: ['my-tasks'] }),
        queryClient.refetchQueries({ queryKey: ['bids', taskId] }),
        queryClient.refetchQueries({ queryKey: ['badge', 'pending-actions'] }),
      ]);
      
      // Navigate to awaiting approval tab where the task now appears
      navigate('/my-tasks?tab=awaiting_approval');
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
    },
  });
};
