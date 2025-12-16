import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

export const useDispute = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (params: { taskId: string; reason: string; evidenceUrls?: string[] }) => {
      const { data, error } = await supabase.functions.invoke('create-dispute', {
        body: params,
      });

      if (error) throw error;
      if (!data.success) throw new Error(data.error || 'Failed to create dispute');
      
      return { ...data, taskId: params.taskId };
    },
    onMutate: async (params) => {
      const { taskId } = params;
      
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['tasks', taskId] });
      await queryClient.cancelQueries({ queryKey: ['my-tasks'] });
      await queryClient.cancelQueries({ queryKey: ['disputes', taskId] });
      await queryClient.cancelQueries({ queryKey: ['escrow', taskId] });

      // Snapshot previous values
      const previousTask = queryClient.getQueryData(['tasks', taskId]);
      const previousMyTasks = queryClient.getQueryData(['my-tasks']);
      const previousDisputes = queryClient.getQueryData(['disputes', taskId]);
      const previousEscrow = queryClient.getQueryData(['escrow', taskId]);

      // Create optimistic dispute
      const optimisticDispute = {
        id: `temp-${Date.now()}`,
        context_id: taskId,
        context_type: 'task',
        opener_id: user?.id,
        reason: params.reason,
        evidence_urls: params.evidenceUrls || [],
        status: 'open',
        resolution: null,
        resolved_at: null,
        resolved_by: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      // Optimistically update disputes list
      queryClient.setQueryData(['disputes', taskId], (old: any[] = []) => 
        [optimisticDispute, ...old]
      );

      // Optimistically update task status
      queryClient.setQueryData(['tasks', taskId], (old: any) => {
        if (!old) return old;
        return { ...old, status: 'disputed' };
      });

      // Optimistically update escrow status
      queryClient.setQueryData(['escrow', taskId], (old: any) => {
        if (!old) return old;
        return { ...old, status: 'disputed' };
      });

      // Optimistically update my-tasks
      queryClient.setQueryData(['my-tasks'], (old: any) => {
        if (!old) return old;
        const updateTaskStatus = (tasks: any[]) =>
          tasks.map(task =>
            task.id === taskId ? { ...task, status: 'disputed' } : task
          );

        return {
          ...old,
          all: updateTaskStatus(old.all || []),
          taskerActiveWork: (old.taskerActiveWork || []).filter((t: any) => t.id !== taskId),
          taskerDisputed: [...(old.taskerDisputed || []),
            ...(old.taskerActiveWork || []).filter((t: any) => t.id === taskId).map((t: any) => ({
              ...t,
              status: 'disputed',
            }))
          ],
          clientInProgress: (old.clientInProgress || []).filter((t: any) => t.id !== taskId),
          clientDisputed: [...(old.clientDisputed || []),
            ...(old.clientInProgress || []).filter((t: any) => t.id === taskId).map((t: any) => ({
              ...t,
              status: 'disputed',
            }))
          ],
        };
      });

      toast.success("Opening dispute...", { duration: 1500 });

      return { previousTask, previousMyTasks, previousDisputes, previousEscrow, taskId };
    },
    onSuccess: async (data) => {
      toast.success("Dispute opened", {
        description: "Our team will review your case and respond within 48 hours.",
      });
      
      await Promise.all([
        queryClient.refetchQueries({ queryKey: ['tasks', data.taskId] }),
        queryClient.refetchQueries({ queryKey: ['my-tasks'] }),
        queryClient.refetchQueries({ queryKey: ['disputes', data.taskId] }),
        queryClient.refetchQueries({ queryKey: ['escrow', data.taskId] }),
        queryClient.invalidateQueries({ queryKey: ['badge', 'pending-actions'] }),
      ]);
    },
    onError: (error: Error, variables, context) => {
      // Rollback on error
      if (context?.previousTask) {
        queryClient.setQueryData(['tasks', context.taskId], context.previousTask);
      }
      if (context?.previousMyTasks) {
        queryClient.setQueryData(['my-tasks'], context.previousMyTasks);
      }
      if (context?.previousDisputes) {
        queryClient.setQueryData(['disputes', context.taskId], context.previousDisputes);
      }
      if (context?.previousEscrow) {
        queryClient.setQueryData(['escrow', context.taskId], context.previousEscrow);
      }
      
      const errorMsg = error?.message?.toLowerCase() || '';
      let description = "We couldn't open your dispute. Please try again.";
      
      if (errorMsg.includes('window') || errorMsg.includes('expired')) {
        description = "The dispute window has closed. Disputes must be opened within 24 hours of completion request.";
      } else if (errorMsg.includes('already')) {
        description = "A dispute has already been opened for this task.";
      } else if (errorMsg.includes('permission') || errorMsg.includes('auth')) {
        description = "You don't have permission to dispute this task.";
      }
      
      toast.error("Couldn't open dispute", {
        description,
      });
    },
  });
};
