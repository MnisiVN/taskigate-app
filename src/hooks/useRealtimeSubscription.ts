import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { RealtimeChannel } from '@supabase/supabase-js';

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

  useEffect(() => {
    if (!enabled) return;

    let channel: RealtimeChannel;
    let debounceTimer: ReturnType<typeof setTimeout>;

    const setupChannel = () => {
      channel = supabase.channel(`${table}-changes`);

      // Subscribe to all changes on the table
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
            
            // Debounce invalidations to prevent excessive re-renders
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => {
              // Invalidate all related queries
              queryKeys.forEach((queryKey) => {
                queryClient.invalidateQueries({ queryKey });
              });
            }, 500); // Wait 500ms before invalidating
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
  }, [table, filter, enabled, queryClient]);
};
