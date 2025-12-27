import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

interface WebhookInboxFilters {
  provider?: string;
  status?: string;
  event_type?: string;
}

export const useAdminWebhookInbox = (filters?: WebhookInboxFilters) => {
  return useQuery({
    queryKey: ['admin-webhook-inbox', filters],
    queryFn: async () => {
      let query = supabase
        .from('webhook_inbox')
        .select('*')
        .order('received_at', { ascending: false })
        .limit(200);

      if (filters?.provider) {
        query = query.eq('provider', filters.provider);
      }
      if (filters?.status) {
        query = query.eq('status', filters.status);
      }
      if (filters?.event_type) {
        query = query.eq('event_type', filters.event_type);
      }

      const { data, error } = await query;

      if (error) throw error;
      return data;
    },
    staleTime: 30 * 1000, // 30 seconds
  });
};
