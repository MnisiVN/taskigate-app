import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface PendingActions {
  awaitingClientReview: number;
  amendmentsToRespond: number;
  unreadMessages: number;
  total: number;
}

export const usePendingTaskerActions = (userId: string | undefined) => {
  return useQuery({
    queryKey: ["pending-tasker-actions", userId],
    queryFn: async (): Promise<PendingActions> => {
      if (!userId) return { awaitingClientReview: 0, amendmentsToRespond: 0, unreadMessages: 0, total: 0 };

      // Get tasks where user is the assigned tasker
      const { data: taskerBids } = await supabase
        .from("bids")
        .select("id, task_id")
        .eq("tasker_id", userId)
        .eq("status", "accepted");

      const acceptedBidIds = taskerBids?.map(b => b.id) || [];
      const taskIds = taskerBids?.map(b => b.task_id) || [];

      // Count tasks awaiting client review (tasker submitted completion)
      let awaitingReviewCount = 0;
      if (acceptedBidIds.length > 0) {
        const { count } = await supabase
          .from("tasks")
          .select("id", { count: "exact", head: true })
          .eq("status", "awaiting_review")
          .in("accepted_bid_id", acceptedBidIds);
        awaitingReviewCount = count || 0;
      }

      // Count amendments awaiting tasker response (where tasker needs to respond)
      let amendmentsCount = 0;
      if (taskIds.length > 0) {
        const { count } = await supabase
          .from("amendments")
          .select("id", { count: "exact", head: true })
          .eq("status", "pending")
          .in("task_id", taskIds)
          .neq("requester_id", userId);
        amendmentsCount = count || 0;
      }

      // Count unread messages in tasks where user is tasker
      let unreadCount = 0;
      if (taskIds.length > 0) {
        const { count } = await supabase
          .from("messages")
          .select("id", { count: "exact", head: true })
          .in("thread_id", taskIds)
          .eq("thread_type", "task")
          .neq("sender_id", userId)
          .is("read_at", null);
        unreadCount = count || 0;
      }

      // Only count actionable items (things tasker can do something about)
      return {
        awaitingClientReview: awaitingReviewCount, // Keep for reference but not in total
        amendmentsToRespond: amendmentsCount,
        unreadMessages: unreadCount,
        total: amendmentsCount + unreadCount, // Only actionable items
      };
    },
    enabled: !!userId,
    staleTime: 1000 * 30, // 30 seconds
  });
};
