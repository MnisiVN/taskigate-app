import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { queryKeys } from "@/lib/queryKeys";

interface SendMessageParams {
  taskId: string;
  body: string;
  attachments?: string[];
}

export const useSendMessage = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ taskId, body, attachments }: SendMessageParams) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { data, error } = await supabase
        .from("messages")
        .insert({
          thread_type: "task",
          thread_id: taskId,
          sender_id: user.id,
          body,
          attachments: attachments || [],
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onMutate: async (variables) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: queryKeys.messages.byTask(variables.taskId) });
      
      // Snapshot previous value
      const previousMessages = queryClient.getQueryData(queryKeys.messages.byTask(variables.taskId));
      
      // Optimistically update to the new value
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const optimisticMessage = {
          id: `temp-${Date.now()}`,
          body: variables.body,
          sender_id: user.id,
          thread_id: variables.taskId,
          thread_type: "task",
          attachments: variables.attachments || [],
          created_at: new Date().toISOString(),
          read_at: null,
          sender: null,
        };
        
        queryClient.setQueryData(
          queryKeys.messages.byTask(variables.taskId),
          (old: any) => old ? [...old, optimisticMessage] : [optimisticMessage]
        );
      }
      
      return { previousMessages };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.messages.byTask(variables.taskId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.messages.conversations() });
    },
    onError: (error, variables, context) => {
      // Rollback on error
      if (context?.previousMessages) {
        queryClient.setQueryData(
          queryKeys.messages.byTask(variables.taskId),
          context.previousMessages
        );
      }
      
      console.error("Failed to send message:", error);
      toast({
        title: "Failed to send message",
        description: "Please try again",
        variant: "destructive",
      });
    },
  });
};