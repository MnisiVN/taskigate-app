import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { queryKeys } from "@/lib/queryKeys";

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
      await queryClient.cancelQueries({ queryKey: queryKeys.messages.byTask(taskId) });
      await queryClient.cancelQueries({ queryKey: queryKeys.messages.badgeUnread(user?.id || '') });
      await queryClient.cancelQueries({ queryKey: queryKeys.messages.conversations() });

      // Snapshot previous values
      const previousMessages = queryClient.getQueryData(queryKeys.messages.byTask(taskId));
      const previousUnreadCount = queryClient.getQueryData(queryKeys.messages.badgeUnread(user?.id || ''));
      const previousConversations = queryClient.getQueryData(queryKeys.messages.conversations());

      // Optimistically update messages - mark all as read
      queryClient.setQueryData(queryKeys.messages.byTask(taskId), (old: any[] | undefined) => {
        if (!old) return old;
        return old.map((msg) => ({
          ...msg,
          read_at: msg.read_at || (msg.sender_id !== user?.id ? new Date().toISOString() : null),
        }));
      });

      // Optimistically update unread count
      queryClient.setQueryData(queryKeys.messages.badgeUnread(user?.id || ''), (old: number | undefined) => {
        // Reduce count, but we don't know exact amount so set to 0 if small
        return old && old > 0 ? Math.max(0, old - 5) : 0;
      });

      // Optimistically update conversations list
      queryClient.setQueryData(queryKeys.messages.conversations(), (old: any[] | undefined) => {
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
      queryClient.invalidateQueries({ queryKey: queryKeys.messages.byTask(taskId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.messages.badgeUnread(user?.id || '') });
    },
    onError: (_, __, context) => {
      // Rollback on error
      if (context?.previousMessages) {
        queryClient.setQueryData(queryKeys.messages.byTask(context.taskId), context.previousMessages);
      }
      if (context?.previousUnreadCount !== undefined) {
        queryClient.setQueryData(queryKeys.messages.badgeUnread(user?.id || ''), context.previousUnreadCount);
      }
      if (context?.previousConversations) {
        queryClient.setQueryData(queryKeys.messages.conversations(), context.previousConversations);
      }
    },
  });
};
