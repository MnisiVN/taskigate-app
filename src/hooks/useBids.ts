import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import type { Tables } from '@/integrations/supabase/types';

type Bid = Tables<'bids'>;
type BidWithProfile = Bid & {
  tasker?: {
    first_name: string | null;
    last_name: string | null;
    avatar_url: string | null;
    rating: number | null;
    total_reviews: number | null;
    kyc_status: string | null;
  } | null;
};

export const useBids = (taskId?: string) => {
  const [bids, setBids] = useState<BidWithProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (!taskId) {
      setBids([]);
      setLoading(false);
      return;
    }

    const fetchBids = async () => {
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from('bids')
          .select(`
            *,
            tasker:profiles!bids_tasker_id_profiles_fkey(
              first_name,
              last_name,
              avatar_url,
              rating,
              total_reviews,
              kyc_status
            )
          `)
          .eq('task_id', taskId)
          .order('created_at', { ascending: false });

        if (error) throw error;
        
        setBids(data || []);
        setError(null);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to fetch bids';
        setError(message);
        console.error('Error fetching bids:', err);
        toast({
          variant: 'destructive',
          title: 'Error',
          description: message,
        });
      } finally {
        setLoading(false);
      }
    };

    fetchBids();
  }, [taskId, toast]);

  return { bids, loading, error };
};

export const useMyBids = () => {
  const [bids, setBids] = useState<BidWithProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (!user) {
      setBids([]);
      setLoading(false);
      return;
    }

    const fetchMyBids = async () => {
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from('bids')
          .select(`
            *,
            task:tasks(*)
          `)
          .eq('tasker_id', user.id)
          .order('created_at', { ascending: false });

        if (error) throw error;
        
        setBids(data || []);
        setError(null);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to fetch your bids';
        setError(message);
        console.error('Error fetching my bids:', err);
        toast({
          variant: 'destructive',
          title: 'Error',
          description: message,
        });
      } finally {
        setLoading(false);
      }
    };

    fetchMyBids();
  }, [user, toast]);

  return { bids, loading, error };
};
