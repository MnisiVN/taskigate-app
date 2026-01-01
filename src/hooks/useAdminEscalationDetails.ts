import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface EscalationDetails {
  task: {
    id: string;
    title: string;
    description: string;
    budget: number;
    category_slug: string | null;
    status: string;
    created_at: string;
    location: string | null;
    attachments: string[] | null;
    completion_evidence: any;
    review_deadline: string | null;
  };
  client: {
    user_id: string;
    first_name: string | null;
    last_name: string | null;
    avatar_url: string | null;
    rating: number | null;
    total_reviews: number | null;
  };
  tasker: {
    user_id: string;
    first_name: string | null;
    last_name: string | null;
    avatar_url: string | null;
    rating: number | null;
    total_reviews: number | null;
  } | null;
  bid: {
    id: string;
    amount: number;
    eta_days: number;
    message: string | null;
  } | null;
  escrow: {
    id: string;
    amount: number;
    status: string;
    platform_fee_percent: number | null;
  } | null;
  amendments: Array<{
    id: string;
    issue_type: string | null;
    reason_category: string;
    reason_details: string;
    proposed_refund: number | null;
    proposed_changes: string | null;
    proposed_days_to_deliver: number | null;
    proposed_days_to_inspect: number | null;
    attachments: any;
    status: string;
    tasker_response: string | null;
    responded_at: string | null;
    escalated_at: string | null;
    escalated_reason: string | null;
    marketplace_decision: string | null;
    marketplace_decided_at: string | null;
    created_at: string;
  }>;
  escalationMessages: Array<{
    id: string;
    body: string;
    sender_id: string;
    created_at: string;
    attachments: string[] | null;
    sender: {
      first_name: string | null;
      last_name: string | null;
      avatar_url: string | null;
    } | null;
  }>;
  // Keep for backwards compatibility with existing task thread
  messages: Array<{
    id: string;
    body: string;
    sender_id: string;
    created_at: string;
    attachments: string[] | null;
    sender: {
      first_name: string | null;
      last_name: string | null;
      avatar_url: string | null;
    } | null;
  }>;
}

export const useAdminEscalationDetails = (taskId: string | undefined) => {
  return useQuery({
    queryKey: ['admin-escalation-details', taskId],
    queryFn: async (): Promise<EscalationDetails | null> => {
      if (!taskId) return null;

      // Fetch task details
      const { data: task, error: taskError } = await supabase
        .from('tasks')
        .select('*')
        .eq('id', taskId)
        .single();

      if (taskError) throw taskError;
      if (!task) return null;

      // Fetch all related data in parallel
      const [
        clientProfileResult,
        amendmentsResult,
        bidResult,
        escrowResult,
      ] = await Promise.all([
        // Client profile
        supabase.rpc('get_public_profile', { profile_user_id: task.client_id }),
        // Amendments (all for history)
        supabase
          .from('amendments')
          .select('*')
          .eq('task_id', taskId)
          .order('created_at', { ascending: false }),
        // Accepted bid
        task.accepted_bid_id
          ? supabase.from('bids').select('*').eq('id', task.accepted_bid_id).single()
          : Promise.resolve({ data: null }),
        // Escrow
        supabase
          .from('escrows')
          .select('*')
          .eq('ref_id', taskId)
          .eq('ref_type', 'task')
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
      ]);

      // Get the latest escalated amendment to use as the thread_id
      const latestAmendment = amendmentsResult.data?.find(a => a.status === 'escalated') || amendmentsResult.data?.[0];
      
      // Fetch escalation thread messages (using amendment ID as thread_id)
      let escalationMessages: any[] = [];
      if (latestAmendment?.id) {
        const { data: escMsgs } = await supabase
          .from('messages')
          .select('id, body, sender_id, created_at, attachments')
          .eq('thread_type', 'escalation')
          .eq('thread_id', latestAmendment.id)
          .order('created_at', { ascending: true });
        escalationMessages = escMsgs || [];
      }

      // Get tasker profile if bid exists
      let taskerProfile = null;
      if (bidResult.data?.tasker_id) {
        const { data } = await supabase.rpc('get_public_profile', { 
          profile_user_id: bidResult.data.tasker_id 
        });
        taskerProfile = data?.[0] || null;
      }

      // Get sender profiles for escalation messages
      const senderIds = [...new Set(escalationMessages.map(m => m.sender_id))];
      let senderProfileMap = new Map();
      if (senderIds.length > 0) {
        const { data: senderProfiles } = await supabase.rpc('get_public_profiles', { 
          profile_user_ids: senderIds 
        });
        senderProfileMap = new Map(
          (senderProfiles || []).map((p: any) => [p.user_id, p])
        );
      }

      const messagesWithSenders = escalationMessages.map(msg => ({
        ...msg,
        sender: senderProfileMap.get(msg.sender_id) || null,
      }));

      return {
        task: {
          id: task.id,
          title: task.title,
          description: task.description,
          budget: task.budget,
          category_slug: task.category_slug,
          status: task.status,
          created_at: task.created_at,
          location: task.location,
          attachments: task.attachments,
          completion_evidence: task.completion_evidence,
          review_deadline: task.review_deadline,
        },
        client: clientProfileResult.data?.[0] || {
          user_id: task.client_id,
          first_name: null,
          last_name: null,
          avatar_url: null,
          rating: null,
          total_reviews: null,
        },
        tasker: taskerProfile,
        bid: bidResult.data ? {
          id: bidResult.data.id,
          amount: bidResult.data.amount,
          eta_days: bidResult.data.eta_days,
          message: bidResult.data.message,
        } : null,
        escrow: escrowResult.data ? {
          id: escrowResult.data.id,
          amount: escrowResult.data.amount,
          status: escrowResult.data.status,
          platform_fee_percent: escrowResult.data.platform_fee_percent,
        } : null,
        amendments: amendmentsResult.data || [],
        escalationMessages: messagesWithSenders,
        messages: messagesWithSenders, // Backwards compatibility
      };
    },
    enabled: !!taskId,
  });
};

// Hook for admin to send messages on escalation thread
export const useAdminSendEscalationMessage = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ amendmentId, taskId, body }: { amendmentId: string; taskId: string; body: string }) => {
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('messages')
        .insert({
          thread_type: 'escalation',
          thread_id: amendmentId,
          sender_id: user.id,
          body,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ 
        queryKey: ['admin-escalation-details', variables.taskId] 
      });
    },
    onError: (error: Error) => {
      toast.error('Failed to send message', { description: error.message });
    },
  });
};

// Backwards compatibility - keep old hook name
export const useAdminSendMessage = useAdminSendEscalationMessage;
