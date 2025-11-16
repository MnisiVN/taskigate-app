import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const useDispute = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: { taskId: string; reason: string; evidenceUrls?: string[] }) => {
      const { data, error } = await supabase.functions.invoke('create-dispute', {
        body: params,
      });

      if (error) throw error;
      if (!data.success) throw new Error(data.error || 'Failed to create dispute');
      
      return data;
    },
    onSuccess: async (data, variables) => {
      const taskId = variables.taskId;
      await Promise.all([
        queryClient.refetchQueries({ queryKey: ['tasks', taskId] }),
        queryClient.refetchQueries({ queryKey: ['my-tasks'] }),
        queryClient.refetchQueries({ queryKey: ['disputes', taskId] }),
      ]);
    },
    onError: (error: Error) => {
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
