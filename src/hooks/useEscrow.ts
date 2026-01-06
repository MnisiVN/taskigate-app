import { useEffect, useRef, useCallback } from 'react';
import { useQuery, useQueryClient, useMutation, keepPreviousData } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import { CACHE_FINANCIAL } from '@/lib/cacheConfig';

type Escrow = Tables<'escrows'>;

interface EscrowTimeline {
  funded: boolean;
  started: boolean;
  delivered: boolean;
  released: boolean;
}

// Extended escrow data with timeline and applied platform fee
interface EscrowData extends Escrow {
  timeline: EscrowTimeline;
  progressPercent: number;
}

function getEscrowTimeline(status: string): EscrowTimeline {
  const timeline: EscrowTimeline = {
    funded: false,
    started: false,
    delivered: false,
    released: false,
  };

  switch (status) {
    case 'released':
      timeline.released = true;
    // falls through
    case 'releasable':
      timeline.delivered = true;
    // falls through
    case 'in_progress': // New status
    case 'started': // Legacy status
      timeline.started = true;
    // falls through
    case 'escrow_funded':
      timeline.funded = true;
      break;
    case 'pending_deposit':
      break;
    default:
      break;
  }

  return timeline;
}

function calculateProgress(timeline: EscrowTimeline): number {
  const steps = [timeline.funded, timeline.started, timeline.delivered, timeline.released];
  const completed = steps.filter(Boolean).length;
  return (completed / steps.length) * 100;
}

function transformEscrow(data: Escrow): EscrowData {
  const timeline = getEscrowTimeline(data.status);
  const progressPercent = calculateProgress(timeline);
  return { ...data, timeline, progressPercent };
}

export const useEscrow = (taskId?: string) => {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['escrow', taskId],
    queryFn: async (): Promise<EscrowData | null> => {
      if (!taskId) return null;

      const { data, error } = await supabase
        .from('escrows')
        .select('*')
        .eq('ref_type', 'task')
        .eq('ref_id', taskId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      if (!data) return null;

      return transformEscrow(data);
    },
    enabled: !!taskId,
    ...CACHE_FINANCIAL,
    placeholderData: keepPreviousData,
  });

  // Subscribe to real-time updates and invalidate cache
  useEffect(() => {
    if (!taskId) return;

    const channel = supabase
      .channel(`escrow-${taskId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'escrows',
          filter: `ref_id=eq.${taskId}`
        },
        () => {
          // Invalidate cache to refetch fresh data
          queryClient.invalidateQueries({ queryKey: ['escrow', taskId] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [taskId, queryClient]);

  return {
    escrow: query.data ?? null,
    loading: query.isLoading,
  };
};

/**
 * Hook to sync escrow status with TradeSafe when stuck in pending_deposit.
 * Automatically polls when escrow is pending_deposit to detect when payment completes.
 */
export const useSyncEscrowStatus = (taskId?: string, escrowStatus?: string) => {
  const queryClient = useQueryClient();
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastSyncRef = useRef<number>(0);

  const syncMutation = useMutation({
    mutationFn: async () => {
      if (!taskId) throw new Error('Task ID required');

      console.log('🔄 Syncing escrow status with TradeSafe for task:', taskId);

      const { data, error } = await supabase.functions.invoke('check-escrow-status', {
        body: { taskId }
      });

      if (error) {
        console.error('❌ Escrow sync error:', error);
        throw new Error(error.message || 'Failed to sync escrow status');
      }

      console.log('✅ Escrow sync result:', data);
      return data;
    },
    onSuccess: (data) => {
      if (data?.updated) {
        console.log('🎉 Escrow status updated, invalidating queries');
        // Invalidate relevant queries to reflect new status
        queryClient.invalidateQueries({ queryKey: ['escrow', taskId] });
        queryClient.invalidateQueries({ queryKey: ['tasks', taskId] });
        queryClient.invalidateQueries({ queryKey: ['task', taskId] });
        queryClient.invalidateQueries({ queryKey: ['my-tasks'] });
      }
    },
  });

  // Manual sync function with rate limiting
  const sync = useCallback(() => {
    const now = Date.now();
    // Rate limit: don't sync more than once every 5 seconds
    if (now - lastSyncRef.current < 5000) {
      console.log('⏳ Rate limiting escrow sync, skipping...');
      return;
    }
    lastSyncRef.current = now;
    syncMutation.mutate();
  }, [syncMutation]);

  // Auto-sync effect for pending_deposit escrows
  useEffect(() => {
    // Only run if escrow is pending_deposit
    if (escrowStatus !== 'pending_deposit' || !taskId) {
      // Clear any existing interval
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
      return;
    }

    console.log('🔍 Escrow is pending_deposit, starting auto-sync...');

    // Initial sync on mount (with small delay to avoid immediate call)
    const initialTimeout = setTimeout(() => {
      if (!syncMutation.isPending) {
        sync();
      }
    }, 1000);

    // Poll every 15 seconds while pending
    pollIntervalRef.current = setInterval(() => {
      if (!syncMutation.isPending) {
        sync();
      }
    }, 15000);

    return () => {
      clearTimeout(initialTimeout);
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
    };
  }, [escrowStatus, taskId, sync, syncMutation.isPending]);

  return {
    sync,
    isSyncing: syncMutation.isPending,
    lastSyncResult: syncMutation.data,
    error: syncMutation.error,
  };
};
