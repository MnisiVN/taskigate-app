import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface SendMessageParams {
  threadId: string;
  body: string;
  attachments?: string[];
  threadType?: 'task' | 'escalation';
}

export const useSendMessage = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ threadId, body, attachments, threadType = 'task' }: SendMessageParams) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { data, error } = await supabase
        .from("messages")
        .insert({
          thread_type: threadType,
          thread_id: threadId,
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
      const { threadId, threadType = 'task' } = variables;
      
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ["task-messages", threadId, threadType] });
      
      // Snapshot previous value
      const previousMessages = queryClient.getQueryData(["task-messages", threadId, threadType]);
      
      // Optimistically update to the new value
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const optimisticMessage = {
          id: `temp-${Date.now()}`,
          body: variables.body,
          sender_id: user.id,
          thread_id: threadId,
          thread_type: threadType,
          attachments: variables.attachments || [],
          created_at: new Date().toISOString(),
          read_at: null,
          sender: null,
        };
        
        queryClient.setQueryData(
          ["task-messages", threadId, threadType],
          (old: any) => old ? [...old, optimisticMessage] : [optimisticMessage]
        );
      }
      
      return { previousMessages, threadId, threadType };
    },
    onSuccess: (_, variables) => {
      const { threadId, threadType = 'task' } = variables;
      queryClient.invalidateQueries({ queryKey: ["task-messages", threadId, threadType] });
      queryClient.invalidateQueries({ queryKey: ["task-conversations"] });
    },
    onError: (error, variables, context) => {
      // Rollback on error
      if (context?.previousMessages) {
        queryClient.setQueryData(
          ["task-messages", context.threadId, context.threadType],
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

// Legacy wrapper for backward compatibility
export const useSendTaskMessage = () => {
  const sendMessage = useSendMessage();
  
  return {
    ...sendMessage,
    mutateAsync: async ({ taskId, body, attachments }: { taskId: string; body: string; attachments?: string[] }) => {
      return sendMessage.mutateAsync({ threadId: taskId, body, attachments, threadType: 'task' });
    },
  };
};
