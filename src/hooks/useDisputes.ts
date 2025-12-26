import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { CACHE_TASK } from "@/lib/cacheConfig";
import { queryKeys } from "@/lib/queryKeys";

export interface Dispute {
  id: string;
  context_type: string;
  context_id: string;
  opener_id: string;
  reason: string;
  evidence_urls: string[];
  status: string;
  resolution: string | null;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
  opener_profile?: {
    first_name: string | null;
    last_name: string | null;
    avatar_url: string | null;
  };
  task?: {
    id: string;
    title: string;
    budget: number;
    client_id: string;
    accepted_bid_id: string | null;
  };
}

export const useDisputes = () => {
  return useQuery({
    queryKey: queryKeys.disputes.all,
    ...CACHE_TASK,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('disputes')
        .select(`
          *,
          opener_profile:opener_id (
            first_name,
            last_name,
            avatar_url
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Fetch task details for disputes
      const disputesWithTasks = await Promise.all(
        (data || []).map(async (dispute) => {
          if (dispute.context_type === 'task') {
            const { data: task } = await supabase
              .from('tasks')
              .select('id, title, budget, client_id, accepted_bid_id')
              .eq('id', dispute.context_id)
              .single();

            return { ...dispute, task };
          }
          return dispute;
        })
      );

      return disputesWithTasks as any as Dispute[];
    },
  });
};

export const useResolveDispute = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: {
      disputeId: string;
      resolution: string;
      action: 'refund_client' | 'release_to_tasker' | 'split_funds';
    }) => {
      const { data, error } = await supabase.functions.invoke('resolve-dispute', {
        body: params,
      });

      if (error) throw error;
      if (!data.success) throw new Error(data.error || 'Failed to resolve dispute');

      return data;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.refetchQueries({ queryKey: queryKeys.disputes.all }),
        queryClient.refetchQueries({ queryKey: queryKeys.tasks.all }),
        queryClient.refetchQueries({ queryKey: queryKeys.tasks.myTasks() }),
      ]);
    },
    onError: (error: Error) => {
      const errorMsg = error?.message?.toLowerCase() || '';
      let description = "We couldn't resolve this dispute. Please try again.";
      
      if (errorMsg.includes('payment') || errorMsg.includes('escrow')) {
        description = "Payment processing issue. Please contact support for assistance.";
      } else if (errorMsg.includes('status') || errorMsg.includes('already')) {
        description = "This dispute has already been resolved or is in an invalid state.";
      } else if (errorMsg.includes('permission') || errorMsg.includes('auth')) {
        description = "You don't have permission to resolve this dispute. Admin access required.";
      }
      
      toast.error("Couldn't resolve dispute", {
        description,
      });
    },
  });
};
