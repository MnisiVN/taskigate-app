import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { CACHE_TASK } from "@/lib/cacheConfig";
import { queryKeys } from "@/lib/queryKeys";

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

const normalizeBid = (bid: any): Bid => {
  if (bid?.profiles) return bid as Bid;

  return {
    id: bid.id,
    task_id: bid.task_id,
    tasker_id: bid.tasker_id,
    amount: bid.amount,
    message: bid.message ?? null,
    eta_days: bid.eta_days ?? 0,
    status: bid.status,
    created_at: bid.created_at,
    updated_at: bid.updated_at,
    attachments: bid.attachments ?? [],
    profiles: {
      first_name: bid.first_name ?? null,
      last_name: bid.last_name ?? null,
      avatar_url: bid.avatar_url ?? null,
      rating: bid.rating ?? null,
      total_reviews: bid.total_reviews ?? null,
      kyc_status: bid.kyc_status ?? null,
    },
  };
};

export const useBids = (taskId: string, enabled: boolean = true) => {
  return useQuery({
    queryKey: queryKeys.bids.byTask(taskId),
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_task_bids', {
        task_uuid: taskId
      });

      if (error) throw error;

      // Map into the normalized shape used throughout the app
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
    // IMPORTANT: also normalize cached/prefetched data that might be in a flat shape
    select: (data: any) => (data || []).map(normalizeBid),
    enabled: !!taskId && enabled,
    ...CACHE_TASK,
  });
};

export const useCreateBid = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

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
      await queryClient.cancelQueries({ queryKey: queryKeys.tasks.myTasks() });
      await queryClient.cancelQueries({ queryKey: queryKeys.bids.byTask(variables.task_id) });
      await queryClient.cancelQueries({ queryKey: queryKeys.tasks.recommended() });

      // Snapshot previous values
      const previousMyTasks = queryClient.getQueryData(queryKeys.tasks.myTasks());
      const previousBids = queryClient.getQueryData(queryKeys.bids.byTask(variables.task_id));

      // Create optimistic bid
      const optimisticBid: Bid = {
        id: `temp-${Date.now()}`,
        task_id: variables.task_id,
        tasker_id: user?.id || '',
        amount: variables.amount,
        message: variables.message,
        eta_days: variables.eta_days,
        status: 'pending',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        attachments: variables.attachments || [],
        profiles: undefined, // Will be populated on refetch
      };

      // Optimistically add bid to bids list
      queryClient.setQueryData(queryKeys.bids.byTask(variables.task_id), (old: Bid[] | undefined) => 
        old ? [optimisticBid, ...old] : [optimisticBid]
      );

      // Optimistically update my-tasks
      queryClient.setQueryData(queryKeys.tasks.myTasks(), (old: any) => {
        if (!old) return old;
        return {
          ...old,
          taskerPendingBids: [...(old.taskerPendingBids || []), 
            ...(old.all || []).filter((t: any) => t.id === variables.task_id)
          ],
        };
      });

      return { previousMyTasks, previousBids, taskId: variables.task_id };
    },
    onSuccess: async (_, variables) => {
      // Await refetches to ensure immediate UI updates
      await Promise.all([
        queryClient.refetchQueries({ queryKey: queryKeys.bids.byTask(variables.task_id) }),
        queryClient.refetchQueries({ queryKey: queryKeys.tasks.detail(variables.task_id) }),
        queryClient.refetchQueries({ queryKey: queryKeys.tasks.myTasks() }),
        queryClient.refetchQueries({ queryKey: queryKeys.badge.pendingActions() }),
        queryClient.refetchQueries({ queryKey: queryKeys.tasks.recommended() }),
        queryClient.refetchQueries({ queryKey: queryKeys.tasks.invited() }),
        queryClient.refetchQueries({ queryKey: queryKeys.bids.userBidTaskIds() }),
      ]);
    },
    onError: (error, variables, context) => {
      // Rollback on error
      if (context?.previousMyTasks) {
        queryClient.setQueryData(queryKeys.tasks.myTasks(), context.previousMyTasks);
      }
      if (context?.previousBids) {
        queryClient.setQueryData(queryKeys.bids.byTask(context.taskId), context.previousBids);
      }
    },
  });
};

export const useUpdateBidStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ bidId, status, platformFeePercent }: { bidId: string; status: string; platformFeePercent?: number }) => {
      if (status === 'accepted') {
        const { data, error } = await supabase.functions.invoke('accept-bid', {
          body: { bidId, platformFeePercent },
        });

        if (error) throw error;
        if (!data.success) throw new Error(data.error || 'Failed to accept bid');

        return { id: bidId, task_id: data.data.taskId, data: data.data };
      }

      const { data, error } = await supabase
        .from('bids')
        .update({ status: status as any })
        .eq('id', bidId)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onMutate: async ({ bidId, status }) => {
      // Get the bid to find task_id
      const allBidsQueries = queryClient.getQueriesData({ queryKey: queryKeys.bids.all });
      let taskId: string | undefined;
      let previousBids: any;

      for (const [key, data] of allBidsQueries) {
        const bids = data as Bid[] | undefined;
        const bid = bids?.find(b => b.id === bidId);
        if (bid) {
          taskId = bid.task_id;
          previousBids = { key, data };
          break;
        }
      }

      if (!taskId) return { bidId, status };

      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: queryKeys.bids.byTask(taskId) });
      await queryClient.cancelQueries({ queryKey: queryKeys.tasks.detail(taskId) });

      // Snapshot previous values
      const previousTask = queryClient.getQueryData(queryKeys.tasks.detail(taskId));

      // Optimistically update bid status
      queryClient.setQueryData(queryKeys.bids.byTask(taskId), (old: Bid[] | undefined) => {
        if (!old) return old;
        
        if (status === 'accepted') {
          // Mark accepted bid and reject others
          return old.map(b => ({
            ...b,
            status: b.id === bidId ? 'accepted' : (b.status === 'pending' ? 'rejected' : b.status),
          }));
        }
        
        return old.map(b => b.id === bidId ? { ...b, status } : b);
      });

      // Optimistically update task status if accepting
      if (status === 'accepted') {
        queryClient.setQueryData(queryKeys.tasks.detail(taskId), (old: any) => {
          if (!old) return old;
          return {
            ...old,
            status: 'assigned',
            accepted_bid_id: bidId,
          };
        });
      }

      return { taskId, previousBids, previousTask, bidId, status };
    },
    onSuccess: (data) => {
      const taskId = data.task_id || (data as any).data?.taskId;
      if (taskId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.bids.byTask(taskId) });
        queryClient.invalidateQueries({ queryKey: queryKeys.tasks.detail(taskId) });
        queryClient.invalidateQueries({ queryKey: queryKeys.tasks.detailLegacy(taskId) });
        queryClient.invalidateQueries({ queryKey: queryKeys.escrow.byTask(taskId) });
      }
      queryClient.invalidateQueries({ queryKey: queryKeys.tasks.myTasks() });
      queryClient.invalidateQueries({ queryKey: queryKeys.badge.pendingActions() });
    },
    onError: (_, __, context) => {
      // Rollback on error
      if (context?.taskId && context?.previousBids) {
        queryClient.setQueryData(queryKeys.bids.byTask(context.taskId), context.previousBids.data);
      }
      if (context?.taskId && context?.previousTask) {
        queryClient.setQueryData(queryKeys.tasks.detail(context.taskId), context.previousTask);
      }
    },
  });
};
