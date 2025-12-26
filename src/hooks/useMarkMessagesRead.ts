import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export const useMarkMessagesRead = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ taskId }: { taskId: string }) => {
      const { error } = await supabase.rpc("mark_messages_as_read", {
        p_thread_id: taskId,
        p_thread_type: "task",
      });

      if (error) throw error;
    },
    onMutate: async ({ taskId }) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ["task-messages", taskId] });
      await queryClient.cancelQueries({ queryKey: ["badge", "unread-messages", user?.id] });
      await queryClient.cancelQueries({ queryKey: ["task-conversations", user?.id] });

      // Snapshot previous values
      const previousMessages = queryClient.getQueryData(["task-messages", taskId]);
      const previousUnreadCount = queryClient.getQueryData(["badge", "unread-messages", user?.id]);
      const previousConversations = queryClient.getQueryData(["task-conversations", user?.id]);

      // Optimistically update messages - mark all as read
      queryClient.setQueryData(["task-messages", taskId], (old: any[] | undefined) => {
        if (!old) return old;
        return old.map((msg) => ({
          ...msg,
          read_at: msg.read_at || (msg.sender_id !== user?.id ? new Date().toISOString() : null),
        }));
      });

      // Optimistically update unread count
      queryClient.setQueryData(["badge", "unread-messages", user?.id], (old: number | undefined) => {
        // Reduce count, but we don't know exact amount so set to 0 if small
        return old && old > 0 ? Math.max(0, old - 5) : 0;
      });

      // Optimistically update conversations list
      queryClient.setQueryData(["task-conversations", user?.id], (old: any[] | undefined) => {
        if (!old) return old;
        return old.map((conv) => {
          if (conv.task_id === taskId || conv.id === taskId) {
            return { ...conv, unread_count: 0 };
          }
          return conv;
        });
      });

      return { previousMessages, previousUnreadCount, previousConversations, taskId };
    },
    onSuccess: (_, { taskId }) => {
      // Refetch to ensure consistency
      queryClient.invalidateQueries({ queryKey: ["task-messages", taskId] });
      queryClient.invalidateQueries({ queryKey: ["badge", "unread-messages", user?.id] });
    },
    onError: (_, __, context) => {
      // Rollback on error
      if (context?.previousMessages) {
        queryClient.setQueryData(["task-messages", context.taskId], context.previousMessages);
      }
      if (context?.previousUnreadCount !== undefined) {
        queryClient.setQueryData(["badge", "unread-messages", user?.id], context.previousUnreadCount);
      }
      if (context?.previousConversations) {
        queryClient.setQueryData(["task-conversations", user?.id], context.previousConversations);
      }
    },
  });
};
