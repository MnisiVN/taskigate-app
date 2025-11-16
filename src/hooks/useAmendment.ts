import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface AmendmentRequest {
  taskId: string;
  reasonCategory: string;
  reasonDetails: string;
  proposedChanges?: string;
  proposedRefund?: number;
}

export const useCreateAmendment = () => {
  const queryClient = useQueryClient();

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
      return data.amendment;
    },
    onSuccess: async (data, variables) => {
      // Only invalidate specific task's data
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['amendments', variables.taskId] }),
        queryClient.invalidateQueries({ queryKey: ['tasks', variables.taskId] }),
        queryClient.invalidateQueries({ queryKey: ['my-tasks'] }),
      ]);
    },
    onError: (error: Error) => {
      toast.error("Couldn't create amendment request", {
        description: error.message || "Please try again.",
      });
    },
  });
};

export const useRespondToAmendment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ amendmentId, accepted, response }: { amendmentId: string; accepted: boolean; response: string }) => {
      const { data, error } = await supabase.functions.invoke('respond-to-amendment', {
        body: {
          amendmentId,
          accepted,
          response,
        },
      });

      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || 'Failed to respond to amendment');
      return data;
    },
    onSuccess: async (data, variables) => {
      // Extract taskId from response or variables
      const taskId = data?.taskId || variables.amendmentId; // Will need to fetch from amendment
      
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['amendments'] }),
        queryClient.invalidateQueries({ queryKey: ['tasks'] }),
        queryClient.invalidateQueries({ queryKey: ['disputes'] }),
        queryClient.invalidateQueries({ queryKey: ['my-tasks'] }),
      ]);
    },
    onError: (error: Error) => {
      toast.error("Couldn't respond to amendment", {
        description: error.message || "Please try again.",
      });
    },
  });
};


export const useAmendments = (taskId: string) => {
  // Real-time updates are handled by parent components (MyTasks, TaskDetails)
  // No need for duplicate subscription here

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
  });
};
