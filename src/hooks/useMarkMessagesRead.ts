import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const useMarkMessagesRead = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ taskId }: { taskId: string }) => {
      const { error } = await supabase.rpc("mark_messages_as_read", {
        p_thread_id: taskId,
        p_thread_type: "task",
      });

      if (error) throw error;
    },
    onSuccess: (_, { taskId }) => {
      // Invalidate messages to refetch with updated read_at timestamps
      queryClient.invalidateQueries({ queryKey: ["task-messages", taskId] });
    },
  });
};
