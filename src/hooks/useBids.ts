import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface Bid {
  id: string;
  task_id: string;
  tasker_id: string;
  amount: number;
  message: string | null;
  eta_days: number;
  status: string;
  created_at: string;
  updated_at: string;
  attachments: string[];
  profiles?: {
    first_name: string | null;
    last_name: string | null;
    avatar_url: string | null;
    rating: number | null;
    total_reviews: number | null;
    kyc_status: string | null;
  };
}

export const useBids = (taskId: string, enabled: boolean = true) => {
  // Real-time updates are handled by parent components (MyTasks, TaskDetails)
  // No need for duplicate subscription here

  return useQuery({
    queryKey: ['bids', taskId],
    queryFn: async () => {
      // Use RPC function to fetch bids - bypasses RLS for consistent access
      const { data, error } = await supabase.rpc('get_task_bids', {
        task_uuid: taskId
      });

      if (error) throw error;
      
      // Map the flat structure to match the expected Bid interface
      return (data || []).map((bid: any) => ({
        id: bid.id,
        task_id: bid.task_id,
        tasker_id: bid.tasker_id,
        amount: bid.amount,
        message: bid.message,
        eta_days: bid.eta_days,
        status: bid.status,
        created_at: bid.created_at,
        updated_at: bid.updated_at,
        attachments: bid.attachments,
        profiles: {
          first_name: bid.first_name,
          last_name: bid.last_name,
          avatar_url: bid.avatar_url,
          rating: bid.rating,
          total_reviews: bid.total_reviews,
          kyc_status: bid.kyc_status,
        }
      })) as Bid[];
    },
    enabled: !!taskId && enabled,
    staleTime: 1 * 60 * 1000, // 1 minute - bids change frequently
    gcTime: 5 * 60 * 1000, // 5 minutes
  });
};

export const useCreateBid = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (bid: {
      task_id: string;
      amount: number;
      message: string;
      eta_days: number;
      attachments?: string[];
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('bids')
        .insert({
          ...bid,
          tasker_id: user.id,
          attachments: bid.attachments || [],
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onMutate: async (variables) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['my-tasks'] });
      await queryClient.cancelQueries({ queryKey: ['tasks', variables.task_id] });

      // Snapshot previous values
      const previousMyTasks = queryClient.getQueryData(['my-tasks']);
      const previousTask = queryClient.getQueryData(['tasks', variables.task_id]);

      // Optimistically update my-tasks to move task to pending bids
      queryClient.setQueryData(['my-tasks'], (old: any) => {
        if (!old) return old;
        
        return {
          ...old,
          taskerPendingBids: [...(old.taskerPendingBids || []), 
            ...(old.all || []).filter((t: any) => t.id === variables.task_id)
          ],
        };
      });

      return { previousMyTasks, previousTask };
    },
    onSuccess: async (_, variables) => {
      // Await refetches to ensure immediate UI updates including badges
      await Promise.all([
        queryClient.refetchQueries({ queryKey: ['bids', variables.task_id] }),
        queryClient.refetchQueries({ queryKey: ['tasks', variables.task_id] }),
        queryClient.refetchQueries({ queryKey: ['my-tasks'] }),
        queryClient.refetchQueries({ queryKey: ['badge', 'pending-actions'] }),
        // Ensure Recommended list updates immediately after bidding
        queryClient.refetchQueries({ queryKey: ['recommended-tasks'] }),
        // Update invited tasks section and user bid tracking
        queryClient.refetchQueries({ queryKey: ['invited-tasks'] }),
        queryClient.refetchQueries({ queryKey: ['user-bid-task-ids'] }),
      ]);
    },
    onError: (error, variables, context: any) => {
      // Rollback on error
      if (context?.previousMyTasks) {
        queryClient.setQueryData(['my-tasks'], context.previousMyTasks);
      }
      if (context?.previousTask) {
        queryClient.setQueryData(['tasks', variables.task_id], context.previousTask);
      }
    },
  });
};

export const useUpdateBidStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ bidId, status }: { bidId: string; status: string }) => {
      // If accepting a bid, use the edge function for atomic operation
      if (status === 'accepted') {
        const { data, error } = await supabase.functions.invoke('accept-bid', {
          body: { bidId },
        });

        if (error) throw error;
        if (!data.success) throw new Error(data.error || 'Failed to accept bid');

        return { id: bidId, task_id: data.data.taskId, data: data.data };
      }

      // For other status changes (like manual reject), use direct update
      const { data, error } = await supabase
        .from('bids')
        .update({ status: status as any })
        .eq('id', bidId)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      // Only invalidate specific task's data
      const taskId = data.task_id || (data as any).data?.taskId;
      if (taskId) {
        queryClient.invalidateQueries({ queryKey: ['bids', taskId] });
        queryClient.invalidateQueries({ queryKey: ['tasks', taskId] });
        queryClient.invalidateQueries({ queryKey: ['escrow', taskId] });
      }
      queryClient.invalidateQueries({ queryKey: ['my-tasks'] });
    },
  });
};
