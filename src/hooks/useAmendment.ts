import { useMutation, useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

interface AmendmentRequest {
  taskId: string;
  reasonCategory: string;
  reasonDetails: string;
  proposedChanges?: string;
  proposedRefund?: number;
  attachments?: string[];
  // New issue type fields
  issueType?: 'discount' | 'rework' | 'extend_inspection';
  proposedDaysToDeliver?: number;
  proposedDaysToInspect?: number;
}

export const useCreateAmendment = (options?: {
  onStatusChange?: (message: string) => void;
}) => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (params: AmendmentRequest) => {
      const { data, error } = await supabase.functions.invoke('create-amendment', {
        body: {
          taskId: params.taskId,
          reasonCategory: params.reasonCategory,
          reasonDetails: params.reasonDetails,
          proposedChanges: params.proposedChanges,
          proposedRefund: params.proposedRefund,
          attachments: params.attachments,
          issueType: params.issueType,
          proposedDaysToDeliver: params.proposedDaysToDeliver,
          proposedDaysToInspect: params.proposedDaysToInspect,
        },
      });

      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || 'Failed to create amendment');
      return { ...data.amendment, taskId: params.taskId };
    },
    onMutate: async (params) => {
      const { taskId } = params;
      
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['amendments', taskId] });
      await queryClient.cancelQueries({ queryKey: ['tasks', taskId] });
      await queryClient.cancelQueries({ queryKey: ['my-tasks'] });

      // Snapshot previous values
      const previousAmendments = queryClient.getQueryData(['amendments', taskId]);
      const previousTask = queryClient.getQueryData(['tasks', taskId]);
      const previousMyTasks = queryClient.getQueryData(['my-tasks']);

      // Create optimistic amendment
      const optimisticAmendment = {
        id: `temp-${Date.now()}`,
        task_id: taskId,
        requester_id: user?.id,
        reason_category: params.reasonCategory,
        reason_details: params.reasonDetails,
        proposed_changes: params.proposedChanges || null,
        proposed_refund: params.proposedRefund || null,
        status: 'pending',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        deadline: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(), // 48 hours
        responded_at: null,
        tasker_response: null,
      };

      // Optimistically update amendments list
      queryClient.setQueryData(['amendments', taskId], (old: any[] = []) => 
        [optimisticAmendment, ...old]
      );

      // Optimistically update task status
      queryClient.setQueryData(['tasks', taskId], (old: any) => {
        if (!old) return old;
        return { ...old, status: 'issue_raised' };
      });

      // Optimistically update my-tasks
      queryClient.setQueryData(['my-tasks'], (old: any) => {
        if (!old) return old;
        const updateTaskStatus = (tasks: any[]) =>
          tasks.map(task =>
            task.id === taskId ? { ...task, status: 'issue_raised' } : task
          );

        return {
          ...old,
          all: updateTaskStatus(old.all || []),
        };
      });

      options?.onStatusChange?.("Submitting issue...");

      return { previousAmendments, previousTask, previousMyTasks, taskId };
    },
    onSuccess: async (data, variables) => {
      options?.onStatusChange?.("Issue submitted!");
      
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['amendments', variables.taskId] }),
        queryClient.invalidateQueries({ queryKey: ['tasks', variables.taskId] }),
        queryClient.invalidateQueries({ queryKey: ['my-tasks'] }),
        queryClient.invalidateQueries({ queryKey: ['badge', 'pending-actions'] }),
      ]);
    },
    onError: (error: Error, variables, context) => {
      // Rollback on error
      if (context?.previousAmendments) {
        queryClient.setQueryData(['amendments', context.taskId], context.previousAmendments);
      }
      if (context?.previousTask) {
        queryClient.setQueryData(['tasks', context.taskId], context.previousTask);
      }
      if (context?.previousMyTasks) {
        queryClient.setQueryData(['my-tasks'], context.previousMyTasks);
      }
      
      toast.error("Couldn't submit issue", {
        description: error.message || "Please try again.",
      });
    },
  });
};

export const useRespondToAmendment = (options?: {
  onStatusChange?: (message: string) => void;
}) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ amendmentId, taskId, accepted, response, counterOffer }: { 
      amendmentId: string; 
      taskId: string;
      accepted: boolean; 
      response: string;
      counterOffer?: {
        type: 'discount' | 'rework' | 'extend_inspection';
        proposedRefund?: number;
        proposedDaysToDeliver?: number;
        proposedDaysToInspect?: number;
        message?: string;
      };
    }) => {
      const { data, error } = await supabase.functions.invoke('respond-to-amendment', {
        body: {
          amendmentId,
          accepted,
          response,
          counterOffer,
        },
      });

      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || 'Failed to respond to amendment');
      return { ...data, taskId, amendmentId, accepted };
    },
    onMutate: async ({ amendmentId, taskId, accepted, response }) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['amendments', taskId] });
      await queryClient.cancelQueries({ queryKey: ['tasks', taskId] });
      await queryClient.cancelQueries({ queryKey: ['my-tasks'] });

      // Snapshot previous values
      const previousAmendments = queryClient.getQueryData(['amendments', taskId]);
      const previousTask = queryClient.getQueryData(['tasks', taskId]);
      const previousMyTasks = queryClient.getQueryData(['my-tasks']);

      const newStatus = accepted ? 'approved' : 'declined';
      const newTaskStatus = accepted ? 'amendment_approved' : 'awaiting_review';

      // Optimistically update amendment
      queryClient.setQueryData(['amendments', taskId], (old: any[] = []) =>
        old.map(amendment =>
          amendment.id === amendmentId
            ? {
                ...amendment,
                status: newStatus,
                tasker_response: response,
                responded_at: new Date().toISOString(),
              }
            : amendment
        )
      );

      // Optimistically update task status
      queryClient.setQueryData(['tasks', taskId], (old: any) => {
        if (!old) return old;
        return { ...old, status: newTaskStatus };
      });

      // Optimistically update my-tasks
      queryClient.setQueryData(['my-tasks'], (old: any) => {
        if (!old) return old;
        const updateTaskStatus = (tasks: any[]) =>
          tasks.map(task =>
            task.id === taskId ? { ...task, status: newTaskStatus } : task
          );

        return {
          ...old,
          all: updateTaskStatus(old.all || []),
        };
      });

      options?.onStatusChange?.(accepted ? "Accepting issue resolution..." : "Declining issue resolution...");

      return { previousAmendments, previousTask, previousMyTasks, taskId };
    },
    onSuccess: async (data) => {
      options?.onStatusChange?.(data.accepted 
        ? "Issue accepted! Redirecting..." 
        : "Issue declined! Redirecting...");
      
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['amendments', data.taskId] }),
        queryClient.invalidateQueries({ queryKey: ['tasks', data.taskId] }),
        queryClient.invalidateQueries({ queryKey: ['disputes'] }),
        queryClient.invalidateQueries({ queryKey: ['my-tasks'] }),
        queryClient.invalidateQueries({ queryKey: ['badge', 'pending-actions'] }),
      ]);
    },
    onError: (error: Error, variables, context) => {
      // Rollback on error
      if (context?.previousAmendments) {
        queryClient.setQueryData(['amendments', context.taskId], context.previousAmendments);
      }
      if (context?.previousTask) {
        queryClient.setQueryData(['tasks', context.taskId], context.previousTask);
      }
      if (context?.previousMyTasks) {
        queryClient.setQueryData(['my-tasks'], context.previousMyTasks);
      }
      
      toast.error("Couldn't respond to issue", {
        description: error.message || "Please try again.",
      });
    },
  });
};


export const useAmendments = (taskId: string) => {
  return useQuery({
    queryKey: ['amendments', taskId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('amendments')
        .select('*')
        .eq('task_id', taskId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!taskId,
    placeholderData: keepPreviousData,
  });
};
