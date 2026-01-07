import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const useEscalateIssue = (options?: {
  onStatusChange?: (message: string) => void;
}) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ taskId, amendmentId, reason }: { 
      taskId: string; 
      amendmentId?: string;
      reason?: string;
    }) => {
      const { data, error } = await supabase.functions.invoke('escalate-issue', {
        body: { taskId, amendmentId, reason },
      });

      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || 'Failed to escalate issue');
      return { ...data, taskId };
    },
    onMutate: async ({ taskId }) => {
      await queryClient.cancelQueries({ queryKey: ['tasks', taskId] });
      await queryClient.cancelQueries({ queryKey: ['amendments', taskId] });
      
      const previousTask = queryClient.getQueryData(['tasks', taskId]);
      
      // Optimistic update
      queryClient.setQueryData(['tasks', taskId], (old: any) => {
        if (!old) return old;
        return { ...old, status: 'escalated' };
      });

      options?.onStatusChange?.("Escalating issue to support...");

      return { previousTask, taskId };
    },
    onSuccess: async (data) => {
      options?.onStatusChange?.("Issue escalated! Our support team will review within 48 hours.");
      // No toast - using overlay messages for success feedback
      
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['tasks', data.taskId] }),
        queryClient.invalidateQueries({ queryKey: ['amendments', data.taskId] }),
        queryClient.invalidateQueries({ queryKey: ['my-tasks'] }),
      ]);
    },
    onError: (error: Error, variables, context) => {
      if (context?.previousTask) {
        queryClient.setQueryData(['tasks', context.taskId], context.previousTask);
      }
      
      toast.error("Couldn't escalate issue", {
        description: error.message || "Please try again.",
      });
    },
  });
};

export const useResolveEscalation = (options?: {
  onStatusChange?: (message: string) => void;
}) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: { 
      amendmentId: string;
      decision: string;
      decisionType: 'discount' | 'rework' | 'extend_inspection' | 'accept_as_is';
      discount?: number;
      daysToDeliver?: number;
      daysToInspect?: number;
      notes?: string;
    }) => {
      // Map 'discount' to 'discountAmount' for the edge function
      const { discount, ...rest } = params;
      const body = {
        ...rest,
        discountAmount: discount,
      };

      const { data, error } = await supabase.functions.invoke('resolve-escalation', {
        body,
      });

      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || 'Failed to resolve escalation');
      return data;
    },
    onSuccess: async () => {
      options?.onStatusChange?.("Escalation resolved!");
      toast.success("Escalation resolved");
      
      await queryClient.invalidateQueries({ queryKey: ['admin-escalations'] });
      await queryClient.invalidateQueries({ queryKey: ['amendments'] });
      await queryClient.invalidateQueries({ queryKey: ['tasks'] });
      await queryClient.invalidateQueries({ queryKey: ['my-tasks'] });
    },
    onError: (error: Error) => {
      toast.error("Couldn't resolve escalation", {
        description: error.message || "Please try again.",
      });
    },
  });
};
