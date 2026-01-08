import { useEffect, useCallback, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { RealtimeChannel } from '@supabase/supabase-js';
import { useAuth } from '@/contexts/AuthContext';
import { useFormMode } from '@/contexts/FormModeContext';

interface RealtimeSubscriptionOptions {
  table: string;
  queryKeys: unknown[][];
  filter?: string;
  enabled?: boolean;
}

export const useRealtimeSubscription = ({
  table,
  queryKeys,
  filter,
  enabled = true,
}: RealtimeSubscriptionOptions) => {
  const queryClient = useQueryClient();
  const { isFormActive } = useFormMode();

  useEffect(() => {
    if (!enabled) return;

    let channel: RealtimeChannel;
    let debounceTimer: ReturnType<typeof setTimeout>;

    const setupChannel = () => {
      channel = supabase.channel(`${table}-changes`);

      channel
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: table,
            filter: filter,
          },
          (payload) => {
            console.log(`🔄 Realtime ${table} change:`, payload);
            
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => {
              // If form is active, mark as stale without immediate refetch
              const refetchType = isFormActive ? 'none' as const : 'active' as const;
              queryKeys.forEach((queryKey) => {
                queryClient.invalidateQueries({ queryKey, refetchType });
              });
            }, 1000); // Increased debounce from 500ms to 1000ms
          }
        )
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            console.log(`✅ Subscribed to ${table} changes`);
          }
        });
    };

    setupChannel();

    return () => {
      clearTimeout(debounceTimer);
      if (channel) {
        supabase.removeChannel(channel);
        console.log(`🔌 Unsubscribed from ${table} changes`);
      }
    };
  }, [table, filter, enabled, queryClient, isFormActive]);
};

/**
 * Global real-time cache sync hook - subscribe to all important tables
 * and intelligently invalidate caches based on events.
 * Note: This hook MUST be used inside AuthProvider and FormModeProvider.
 */
export const useGlobalRealtimeSync = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { isFormActive } = useFormMode();
  const channelsRef = useRef<RealtimeChannel[]>([]);
  const debounceTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const isFormActiveRef = useRef(isFormActive);

  // Keep ref in sync with state
  useEffect(() => {
    isFormActiveRef.current = isFormActive;
  }, [isFormActive]);

  const debouncedInvalidate = useCallback((key: string, queryKeys: unknown[][], delay = 2000) => {
    const existingTimer = debounceTimers.current.get(key);
    if (existingTimer) clearTimeout(existingTimer);
    
    const timer = setTimeout(() => {
      // If form is active, mark as stale without immediate refetch
      const refetchType = isFormActiveRef.current ? 'none' as const : 'active' as const;
      queryKeys.forEach((queryKey) => {
        queryClient.invalidateQueries({ queryKey, refetchType });
      });
      debounceTimers.current.delete(key);
    }, delay);
    
    debounceTimers.current.set(key, timer);
  }, [queryClient]);

  useEffect(() => {
    if (!user) return;

    // Tasks channel - handle task changes
    const tasksChannel = supabase
      .channel('global-tasks')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tasks' },
        (payload) => {
          const newData = payload.new as Record<string, any> | null;
          const oldData = payload.old as Record<string, any> | null;
          const taskId = newData?.id || oldData?.id;
          console.log('🔄 Task change:', payload.eventType, taskId);
          
          debouncedInvalidate('tasks', [
            ['tasks'], // Matches all ['tasks', ...] queries including useOpenTasks
            ['my-tasks'],
            ['recommended-tasks'],
            ['tasks', taskId],
            ['task-details', taskId], // backwards compatibility
            ['badge', 'pending-actions', user.id],
          ]);

          // If task client is current user, also invalidate client-specific queries
          if (newData?.client_id === user.id || oldData?.client_id === user.id) {
            debouncedInvalidate('client-tasks', [
              ['client-open-tasks', user.id],
              ['tasks-awaiting-payment', user.id],
            ]);
          }
        }
      )
      .subscribe();

    // Bids channel
    const bidsChannel = supabase
      .channel('global-bids')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'bids' },
        (payload) => {
          const newData = payload.new as Record<string, any> | null;
          const oldData = payload.old as Record<string, any> | null;
          const taskId = newData?.task_id || oldData?.task_id;
          console.log('🔄 Bid change:', payload.eventType, taskId);
          
          debouncedInvalidate('bids', [
            ['bids', taskId],
            ['my-tasks'],
            ['badge', 'pending-actions', user.id],
          ]);

          // If tasker is current user
          if (newData?.tasker_id === user.id || oldData?.tasker_id === user.id) {
            debouncedInvalidate('tasker-bids', [
              ['invited-tasks', user.id],
              ['user-bid-task-ids', user.id],
            ]);
          }
        }
      )
      .subscribe();

    // Messages channel
    const messagesChannel = supabase
      .channel('global-messages')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (payload) => {
          const newData = payload.new as Record<string, any> | null;
          const threadId = newData?.thread_id;
          console.log('🔄 New message:', threadId);
          
          // Only invalidate if message is not from current user
          if (newData?.sender_id !== user.id) {
            debouncedInvalidate('messages', [
              ['badge', 'unread-messages', user.id],
              ['task-conversations', user.id],
              ['task-messages', threadId],
            ], 100); // Faster for messages
          }
        }
      )
      .subscribe();

    // Escrows channel
    const escrowsChannel = supabase
      .channel('global-escrows')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'escrows' },
        (payload) => {
          const newData = payload.new as Record<string, any> | null;
          const oldData = payload.old as Record<string, any> | null;
          const refId = newData?.ref_id || oldData?.ref_id;
          console.log('🔄 Escrow change:', payload.eventType, refId);
          
          debouncedInvalidate('escrows', [
            ['escrow', refId],
            ['my-tasks'],
            ['tasks-awaiting-payment', user.id],
          ]);

          // If user is payer or payee, invalidate wallet
          if (newData?.payer_id === user.id || newData?.payee_id === user.id) {
            debouncedInvalidate('wallet-escrow', [
              ['wallet', user.id],
              ['tradesafe-balance', user.id],
              ['tradesafe-monthly-spending', user.id],
            ]);
          }
        }
      )
      .subscribe();

    // Notifications channel
    const notificationsChannel = supabase
      .channel('global-notifications')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` },
        () => {
          console.log('🔄 New notification');
          
          debouncedInvalidate('notifications', [
            ['notifications', user.id],
          ], 100);
        }
      )
      .subscribe();

    // Reviews channel
    const reviewsChannel = supabase
      .channel('global-reviews')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'reviews' },
        (payload) => {
          const newData = payload.new as Record<string, any> | null;
          console.log('🔄 New review');
          
          // If user is ratee, update their profile cache
          if (newData?.ratee_id === user.id) {
            debouncedInvalidate('reviews', [
              ['profile', user.id],
              ['recent-reviews-received', user.id],
              ['tasker-details', user.id],
            ]);
          }
        }
      )
      .subscribe();

    // Amendments channel
    const amendmentsChannel = supabase
      .channel('global-amendments')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'amendments' },
        (payload) => {
          const newData = payload.new as Record<string, any> | null;
          const oldData = payload.old as Record<string, any> | null;
          const taskId = newData?.task_id || oldData?.task_id;
          console.log('🔄 Amendment change:', taskId);
          
          debouncedInvalidate('amendments', [
            ['amendments', taskId],
            ['tasks', taskId],
            ['my-tasks'],
            ['badge', 'pending-actions', user.id],
          ]);
        }
      )
      .subscribe();

    // Wallet ledger channel - for earnings updates
    const walletLedgerChannel = supabase
      .channel('global-wallet-ledger')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'wallet_ledger' },
        () => {
          console.log('🔄 Wallet ledger entry');
          
          debouncedInvalidate('wallet-ledger', [
            ['wallet', user.id],
            ['tradesafe-balance', user.id],
            ['tradesafe-weekly-earnings', user.id],
            ['tradesafe-monthly-earnings', user.id],
            ['wallet-analytics', user.id],
          ]);
        }
      )
      .subscribe();

    channelsRef.current = [
      tasksChannel,
      bidsChannel,
      messagesChannel,
      escrowsChannel,
      notificationsChannel,
      reviewsChannel,
      amendmentsChannel,
      walletLedgerChannel,
    ];

    console.log('✅ Global realtime sync initialized');

    return () => {
      // Clear all debounce timers
      debounceTimers.current.forEach((timer) => clearTimeout(timer));
      debounceTimers.current.clear();
      
      // Remove all channels
      channelsRef.current.forEach((channel) => {
        supabase.removeChannel(channel);
      });
      channelsRef.current = [];
      
      console.log('🔌 Global realtime sync disconnected');
    };
  }, [user, queryClient, debouncedInvalidate]);
};
