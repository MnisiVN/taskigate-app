import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface MarkMessagesReadParams {
  threadId: string;
  threadType?: 'task' | 'escalation';
}

export const useMarkMessagesRead = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ threadId, threadType = 'task' }: MarkMessagesReadParams) => {
      const { error } = await supabase.rpc("mark_messages_as_read", {
        p_thread_id: threadId,
        p_thread_type: threadType,
      });

      if (error) throw error;
    },
    onMutate: async ({ threadId, threadType = 'task' }) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ["task-messages", threadId, threadType] });
      await queryClient.cancelQueries({ queryKey: ["badge", "unread-messages", user?.id] });
      await queryClient.cancelQueries({ queryKey: ["task-conversations"] });

      // Snapshot previous values
      const previousMessages = queryClient.getQueryData(["task-messages", threadId, threadType]);
      const previousUnreadCount = queryClient.getQueryData(["badge", "unread-messages", user?.id]);
      const previousConversations = queryClient.getQueryData(["task-conversations"]);

      // Optimistically update messages - mark all as read
      queryClient.setQueryData(["task-messages", threadId, threadType], (old: any[] | undefined) => {
        if (!old) return old;
        return old.map((msg) => ({
          ...msg,
          read_at: msg.read_at || (msg.sender_id !== user?.id ? new Date().toISOString() : null),
        }));
      });

      // Optimistically update unread count
      queryClient.setQueryData(["badge", "unread-messages", user?.id], (old: number | undefined) => {
        return old && old > 0 ? Math.max(0, old - 5) : 0;
      });

      // Optimistically update conversations list
      queryClient.setQueryData(["task-conversations"], (old: any[] | undefined) => {
        if (!old) return old;
        return old.map((conv) => {
          if (conv.id === threadId || conv.task_id === threadId) {
            return { ...conv, unread_count: 0 };
          }
          return conv;
        });
      });

      return { previousMessages, previousUnreadCount, previousConversations, threadId, threadType };
    },
    onSuccess: (_, { threadId, threadType = 'task' }) => {
      // Refetch to ensure consistency
      queryClient.invalidateQueries({ queryKey: ["task-messages", threadId, threadType] });
      queryClient.invalidateQueries({ queryKey: ["badge", "unread-messages", user?.id] });
      queryClient.invalidateQueries({ queryKey: ["task-conversations"] });
    },
    onError: (_, __, context) => {
      // Rollback on error
      if (context?.previousMessages) {
        queryClient.setQueryData(["task-messages", context.threadId, context.threadType], context.previousMessages);
      }
      if (context?.previousUnreadCount !== undefined) {
        queryClient.setQueryData(["badge", "unread-messages", user?.id], context.previousUnreadCount);
      }
      if (context?.previousConversations) {
        queryClient.setQueryData(["task-conversations"], context.previousConversations);
      }
    },
  });
};
