import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import { CACHE_FINANCIAL } from '@/lib/cacheConfig';
import { queryKeys } from '@/lib/queryKeys';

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
    case 'started':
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
    queryKey: queryKeys.escrow.byTask(taskId!),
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
          queryClient.invalidateQueries({ queryKey: queryKeys.escrow.byTask(taskId) });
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
