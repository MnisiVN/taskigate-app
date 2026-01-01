import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface PendingActions {
  readyToStart: number;
  inProgress: number;
  disputed: number;
  amendmentsToRespond: number;
  unreadMessages: number;
  total: number;
}

export const usePendingTaskerActions = (userId: string | undefined) => {
  return useQuery({
    queryKey: ["pending-tasker-actions", userId],
    queryFn: async (): Promise<PendingActions> => {
      if (!userId) return { readyToStart: 0, inProgress: 0, disputed: 0, amendmentsToRespond: 0, unreadMessages: 0, total: 0 };

      // Get tasks where user is the assigned tasker
      const { data: taskerBids } = await supabase
        .from("bids")
        .select("id, task_id")
        .eq("tasker_id", userId)
        .eq("status", "accepted");

      const acceptedBidIds = taskerBids?.map(b => b.id) || [];
      const taskIds = taskerBids?.map(b => b.task_id) || [];

      // Count tasks ready to start (funded, assigned_funded status OR assigned with escrow_funded)
      let readyToStartCount = 0;
      if (acceptedBidIds.length > 0) {
        // Count "funded" status tasks
        const { count: fundedCount } = await supabase
          .from("tasks")
          .select("id", { count: "exact", head: true })
          .eq("status", "funded")
          .in("accepted_bid_id", acceptedBidIds);
        
        // Count "assigned_funded" status tasks
        const { count: assignedFundedCount } = await supabase
          .from("tasks")
          .select("id", { count: "exact", head: true })
          .eq("status", "assigned_funded")
          .in("accepted_bid_id", acceptedBidIds);
        
        // Count "assigned" status tasks with escrow_funded
        const { data: assignedTasks } = await supabase
          .from("tasks")
          .select("id")
          .eq("status", "assigned")
          .in("accepted_bid_id", acceptedBidIds);
        
        let assignedWithEscrowCount = 0;
        if (assignedTasks && assignedTasks.length > 0) {
          const taskIds = assignedTasks.map(t => t.id);
          const { count: escrowFundedCount } = await supabase
            .from("escrows")
            .select("id", { count: "exact", head: true })
            .eq("ref_type", "task")
            .eq("status", "escrow_funded")
            .in("ref_id", taskIds);
          assignedWithEscrowCount = escrowFundedCount || 0;
        }
        
        readyToStartCount = (fundedCount || 0) + (assignedFundedCount || 0) + assignedWithEscrowCount;
      }

      // Count tasks in progress or amendment approved (need to complete/resubmit)
      let inProgressCount = 0;
      if (acceptedBidIds.length > 0) {
        const { count } = await supabase
          .from("tasks")
          .select("id", { count: "exact", head: true })
          .in("status", ["in_progress", "amendment_approved"])
          .in("accepted_bid_id", acceptedBidIds);
        inProgressCount = count || 0;
      }

      // Count disputed tasks
      let disputedCount = 0;
      if (acceptedBidIds.length > 0) {
        const { count } = await supabase
          .from("tasks")
          .select("id", { count: "exact", head: true })
          .eq("status", "disputed")
          .in("accepted_bid_id", acceptedBidIds);
        disputedCount = count || 0;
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
        // Count unread task messages
        const { count: taskMsgCount } = await supabase
          .from("messages")
          .select("id", { count: "exact", head: true })
          .in("thread_id", taskIds)
          .eq("thread_type", "task")
          .neq("sender_id", userId)
          .is("read_at", null);
        
        // Get escalation amendments for tasker's tasks
        const { data: escalationAmendments } = await supabase
          .from("amendments")
          .select("id")
          .in("task_id", taskIds)
          .eq("status", "escalated");
        
        let escalationMsgCount = 0;
        if (escalationAmendments && escalationAmendments.length > 0) {
          const amendmentIds = escalationAmendments.map(a => a.id);
          const { count } = await supabase
            .from("messages")
            .select("id", { count: "exact", head: true })
            .in("thread_id", amendmentIds)
            .eq("thread_type", "escalation")
            .neq("sender_id", userId)
            .is("read_at", null);
          escalationMsgCount = count || 0;
        }
        
        unreadCount = (taskMsgCount || 0) + escalationMsgCount;
      }

      return {
        readyToStart: readyToStartCount,
        inProgress: inProgressCount,
        disputed: disputedCount,
        amendmentsToRespond: amendmentsCount,
        unreadMessages: unreadCount,
        total: readyToStartCount + inProgressCount + disputedCount + amendmentsCount + unreadCount,
      };
    },
    enabled: !!userId,
    staleTime: 1000 * 30, // 30 seconds
  });
};
