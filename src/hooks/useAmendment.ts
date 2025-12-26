import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { queryKeys } from "@/lib/queryKeys";

interface AmendmentRequest {
  taskId: string;
  reasonCategory: string;
  reasonDetails: string;
  proposedChanges?: string;
  proposedRefund?: number;
}

export const useCreateAmendment = () => {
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
        },
      });

      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || 'Failed to create amendment');
      return { ...data.amendment, taskId: params.taskId };
    },
    onMutate: async (params) => {
      const { taskId } = params;
      
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: queryKeys.amendments.byTask(taskId) });
      await queryClient.cancelQueries({ queryKey: queryKeys.tasks.detail(taskId) });
      await queryClient.cancelQueries({ queryKey: queryKeys.tasks.myTasks() });

      // Snapshot previous values
      const previousAmendments = queryClient.getQueryData(queryKeys.amendments.byTask(taskId));
      const previousTask = queryClient.getQueryData(queryKeys.tasks.detail(taskId));
      const previousMyTasks = queryClient.getQueryData(queryKeys.tasks.myTasks());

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
      queryClient.setQueryData(queryKeys.amendments.byTask(taskId), (old: any[] = []) => 
        [optimisticAmendment, ...old]
      );

      // Optimistically update task status
      queryClient.setQueryData(queryKeys.tasks.detail(taskId), (old: any) => {
        if (!old) return old;
        return { ...old, status: 'amendment_requested' };
      });

      // Optimistically update my-tasks
      queryClient.setQueryData(queryKeys.tasks.myTasks(), (old: any) => {
        if (!old) return old;
        const updateTaskStatus = (tasks: any[]) =>
          tasks.map(task =>
            task.id === taskId ? { ...task, status: 'amendment_requested' } : task
          );

        return {
          ...old,
          all: updateTaskStatus(old.all || []),
        };
      });

      toast.success("Submitting amendment request...", { duration: 1500 });

      return { previousAmendments, previousTask, previousMyTasks, taskId };
    },
    onSuccess: async (data, variables) => {
      toast.success("Amendment request submitted", {
        description: "The tasker has 48 hours to respond.",
      });
      
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.amendments.byTask(variables.taskId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.tasks.detail(variables.taskId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.tasks.myTasks() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.badge.pendingActions() }),
      ]);
    },
    onError: (error: Error, variables, context) => {
      // Rollback on error
      if (context?.previousAmendments) {
        queryClient.setQueryData(queryKeys.amendments.byTask(context.taskId), context.previousAmendments);
      }
      if (context?.previousTask) {
        queryClient.setQueryData(queryKeys.tasks.detail(context.taskId), context.previousTask);
      }
      if (context?.previousMyTasks) {
        queryClient.setQueryData(queryKeys.tasks.myTasks(), context.previousMyTasks);
      }
      
      toast.error("Couldn't create amendment request", {
        description: error.message || "Please try again.",
      });
    },
  });
};

export const useRespondToAmendment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ amendmentId, taskId, accepted, response }: { 
      amendmentId: string; 
      taskId: string;
      accepted: boolean; 
      response: string 
    }) => {
      const { data, error } = await supabase.functions.invoke('respond-to-amendment', {
        body: {
          amendmentId,
          accepted,
          response,
        },
      });

      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || 'Failed to respond to amendment');
      return { ...data, taskId, amendmentId, accepted };
    },
    onMutate: async ({ amendmentId, taskId, accepted, response }) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: queryKeys.amendments.byTask(taskId) });
      await queryClient.cancelQueries({ queryKey: queryKeys.tasks.detail(taskId) });
      await queryClient.cancelQueries({ queryKey: queryKeys.tasks.myTasks() });

      // Snapshot previous values
      const previousAmendments = queryClient.getQueryData(queryKeys.amendments.byTask(taskId));
      const previousTask = queryClient.getQueryData(queryKeys.tasks.detail(taskId));
      const previousMyTasks = queryClient.getQueryData(queryKeys.tasks.myTasks());

      const newStatus = accepted ? 'approved' : 'rejected';
      const newTaskStatus = accepted ? 'amendment_approved' : 'in_progress';

      // Optimistically update amendment
      queryClient.setQueryData(queryKeys.amendments.byTask(taskId), (old: any[] = []) =>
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
      queryClient.setQueryData(queryKeys.tasks.detail(taskId), (old: any) => {
        if (!old) return old;
        return { ...old, status: newTaskStatus };
      });

      // Optimistically update my-tasks
      queryClient.setQueryData(queryKeys.tasks.myTasks(), (old: any) => {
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

      toast.success(accepted ? "Accepting amendment..." : "Declining amendment...", { duration: 1500 });

      return { previousAmendments, previousTask, previousMyTasks, taskId };
    },
    onSuccess: async (data) => {
      toast.success(data.accepted ? "Amendment accepted" : "Amendment declined", {
        description: data.accepted 
          ? "The task terms have been updated."
          : "The original terms remain in effect.",
      });
      
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.amendments.byTask(data.taskId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.tasks.detail(data.taskId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.disputes.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.tasks.myTasks() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.badge.pendingActions() }),
      ]);
    },
    onError: (error: Error, variables, context) => {
      // Rollback on error
      if (context?.previousAmendments) {
        queryClient.setQueryData(queryKeys.amendments.byTask(context.taskId), context.previousAmendments);
      }
      if (context?.previousTask) {
        queryClient.setQueryData(queryKeys.tasks.detail(context.taskId), context.previousTask);
      }
      if (context?.previousMyTasks) {
        queryClient.setQueryData(queryKeys.tasks.myTasks(), context.previousMyTasks);
      }
      
      toast.error("Couldn't respond to amendment", {
        description: error.message || "Please try again.",
      });
    },
  });
};


export const useAmendments = (taskId: string) => {
  return useQuery({
    queryKey: queryKeys.amendments.byTask(taskId),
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
  });
};
