import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { CACHE_REALTIME } from "@/lib/cacheConfig";
import { queryKeys } from "@/lib/queryKeys";

export interface Notification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  task_id: string | null;
  bid_id: string | null;
  metadata: any;
  created_at: string;
}

export const useNotifications = () => {
  const [unreadCount, setUnreadCount] = useState(0);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: notifications = [], isLoading: loading } = useQuery({
    queryKey: queryKeys.notifications.all,
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      return data || [];
    },
    ...CACHE_REALTIME,
  });

  useEffect(() => {
    setUnreadCount(notifications?.filter(n => !n.read).length || 0);
  }, [notifications]);

  useEffect(() => {
    const channel = supabase
      .channel('notifications-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications'
        },
        (payload) => {
          const newNotification = payload.new as Notification;
          queryClient.setQueryData(queryKeys.notifications.all, (old: Notification[] = []) => 
            [newNotification, ...old]
          );
          setUnreadCount(prev => prev + 1);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'notifications'
        },
        (payload) => {
          const updatedNotification = payload.new as Notification;
          queryClient.setQueryData(queryKeys.notifications.all, (old: Notification[] = []) =>
            old.map(n => n.id === updatedNotification.id ? updatedNotification : n)
          );
          if (updatedNotification.read) {
            setUnreadCount(prev => Math.max(0, prev - 1));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [toast, queryClient]);

  // Optimistic mark as read mutation
  const markAsReadMutation = useMutation({
    mutationFn: async (notificationId: string) => {
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('id', notificationId);

      if (error) throw error;
    },
    onMutate: async (notificationId) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: queryKeys.notifications.all });

      // Snapshot previous value
      const previousNotifications = queryClient.getQueryData(queryKeys.notifications.all);

      // Optimistically update
      queryClient.setQueryData(queryKeys.notifications.all, (old: Notification[] = []) =>
        old.map(n => n.id === notificationId ? { ...n, read: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));

      return { previousNotifications, notificationId };
    },
    onError: (_, __, context) => {
      // Rollback on error
      if (context?.previousNotifications) {
        queryClient.setQueryData(queryKeys.notifications.all, context.previousNotifications);
        setUnreadCount(notifications?.filter(n => !n.read).length || 0);
      }
      toast({
        title: "Error",
        description: "Failed to mark notification as read",
        variant: "destructive"
      });
    },
  });

  // Optimistic mark all as read mutation
  const markAllAsReadMutation = useMutation({
    mutationFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('user_id', user.id)
        .eq('read', false);

      if (error) throw error;
    },
    onMutate: async () => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: queryKeys.notifications.all });

      // Snapshot previous value
      const previousNotifications = queryClient.getQueryData(queryKeys.notifications.all);
      const previousUnreadCount = unreadCount;

      // Optimistically mark all as read
      queryClient.setQueryData(queryKeys.notifications.all, (old: Notification[] = []) =>
        old.map(n => ({ ...n, read: true }))
      );
      setUnreadCount(0);

      return { previousNotifications, previousUnreadCount };
    },
    onError: (_, __, context) => {
      // Rollback on error
      if (context?.previousNotifications) {
        queryClient.setQueryData(queryKeys.notifications.all, context.previousNotifications);
        setUnreadCount(context.previousUnreadCount || 0);
      }
      toast({
        title: "Error",
        description: "Failed to mark all notifications as read",
        variant: "destructive"
      });
    },
  });

  const markAsRead = (notificationId: string) => markAsReadMutation.mutate(notificationId);
  const markAllAsRead = () => markAllAsReadMutation.mutate();

  return {
    notifications,
    unreadCount,
    loading,
    markAsRead,
    markAllAsRead,
    refresh: () => queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all })
  };
};
