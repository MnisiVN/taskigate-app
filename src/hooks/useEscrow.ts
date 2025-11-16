import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';

type Escrow = Tables<'escrows'>;

interface EscrowTimeline {
  funded: boolean;
  started: boolean;
  delivered: boolean;
  released: boolean;
}

interface EscrowData extends Escrow {
  timeline: EscrowTimeline;
  progressPercent: number;
}

export const useEscrow = (taskId?: string) => {
  const [escrow, setEscrow] = useState<EscrowData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!taskId) {
      setLoading(false);
      return;
    }

    const fetchEscrow = async () => {
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from('escrows')
          .select('*')
          .eq('ref_type', 'task')
          .eq('ref_id', taskId)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (error) throw error;

        if (data) {
          const timeline = getEscrowTimeline(data.status);
          const progressPercent = calculateProgress(timeline);
          setEscrow({ ...data, timeline, progressPercent });
        } else {
          setEscrow(null);
        }
      } catch (error) {
        console.error('Error fetching escrow:', error);
        setEscrow(null);
      } finally {
        setLoading(false);
      }
    };

    fetchEscrow();

    // Subscribe to real-time updates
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
        (payload) => {
          if (payload.eventType === 'UPDATE' || payload.eventType === 'INSERT') {
            const newData = payload.new as Escrow;
            const timeline = getEscrowTimeline(newData.status);
            const progressPercent = calculateProgress(timeline);
            setEscrow({ ...newData, timeline, progressPercent });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [taskId]);

  return { escrow, loading };
};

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
    case 'releasable':
      timeline.delivered = true;
    case 'started':
      timeline.started = true;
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
