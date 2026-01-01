import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface PendingClientActions {
  awaitingPayment: number;
  pendingBids: number;
  tasksWithBids: number;
  awaitingReview: number;
  pendingReviews: number;
  disputed: number;
  unreadMessages: number;
  total: number;
}

export const usePendingClientActions = (userId: string | undefined) => {
  return useQuery({
    queryKey: ["pending-client-actions", userId],
    queryFn: async (): Promise<PendingClientActions> => {
      if (!userId) return { 
        awaitingPayment: 0, 
        pendingBids: 0, 
        tasksWithBids: 0,
        awaitingReview: 0, 
        pendingReviews: 0, 
        disputed: 0, 
        unreadMessages: 0, 
        total: 0 
      };

      // Count tasks awaiting payment (assigned status with pending_deposit escrow or no escrow)
      const { data: assignedTasks } = await supabase
        .from("tasks")
        .select("id")
        .eq("client_id", userId)
        .in("status", ["assigned", "in_escrow"]);

      let awaitingPaymentCount = 0;
      if (assignedTasks && assignedTasks.length > 0) {
        const taskIds = assignedTasks.map(t => t.id);
        
        // Get escrows for these tasks
        const { data: escrows } = await supabase
          .from("escrows")
          .select("ref_id, status")
          .eq("ref_type", "task")
          .in("ref_id", taskIds);
        
        const escrowMap = new Map(escrows?.map(e => [e.ref_id, e.status]) || []);
        
        // Count tasks with pending_deposit or no escrow
        awaitingPaymentCount = assignedTasks.filter(task => {
          const escrowStatus = escrowMap.get(task.id);
          return escrowStatus === 'pending_deposit' || !escrowStatus;
        }).length;
      }

      // Count open tasks with pending bids to review
      const { data: openTasks } = await supabase
        .from("tasks")
        .select("id")
        .eq("client_id", userId)
        .eq("status", "open");

      let pendingBidsCount = 0;
      let tasksWithBidsCount = 0;
      if (openTasks && openTasks.length > 0) {
        const taskIds = openTasks.map(t => t.id);
        
        // Get all pending bids for these tasks
        const { data: pendingBids } = await supabase
          .from("bids")
          .select("id, task_id")
          .in("task_id", taskIds)
          .eq("status", "pending");
        
        pendingBidsCount = pendingBids?.length || 0;
        
        // Count unique tasks that have bids
        const uniqueTasksWithBids = new Set(pendingBids?.map(b => b.task_id) || []);
        tasksWithBidsCount = uniqueTasksWithBids.size;
      }

      // Count tasks awaiting client review (completion_requested status)
      const { count: awaitingReviewCount } = await supabase
        .from("tasks")
        .select("id", { count: "exact", head: true })
        .eq("client_id", userId)
        .eq("status", "awaiting_review");

      // Count completed tasks needing reviews
      const { data: completedTasks } = await supabase
        .from("tasks")
        .select("id")
        .eq("client_id", userId)
        .eq("status", "completed");

      let pendingReviewsCount = 0;
      if (completedTasks && completedTasks.length > 0) {
        const taskIds = completedTasks.map(t => t.id);
        
        // Check which ones don't have reviews yet
        const { data: existingReviews } = await supabase
          .from("reviews")
          .select("context_id")
          .eq("context_type", "task")
          .eq("rater_id", userId)
          .in("context_id", taskIds);
        
        const reviewedTaskIds = new Set(existingReviews?.map(r => r.context_id) || []);
        pendingReviewsCount = completedTasks.filter(t => !reviewedTaskIds.has(t.id)).length;
      }

      // Count disputed tasks
      const { count: disputedCount } = await supabase
        .from("tasks")
        .select("id", { count: "exact", head: true })
        .eq("client_id", userId)
        .eq("status", "disputed");

      // Count unread messages in client's tasks
      const { data: clientTasks } = await supabase
        .from("tasks")
        .select("id")
        .eq("client_id", userId);

      let unreadCount = 0;
      if (clientTasks && clientTasks.length > 0) {
        const taskIds = clientTasks.map(t => t.id);
        
        // Count unread task messages
        const { count: taskMsgCount } = await supabase
          .from("messages")
          .select("id", { count: "exact", head: true })
          .in("thread_id", taskIds)
          .eq("thread_type", "task")
          .neq("sender_id", userId)
          .is("read_at", null);
        
        // Get escalation amendments for client's tasks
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
        awaitingPayment: awaitingPaymentCount,
        pendingBids: pendingBidsCount,
        tasksWithBids: tasksWithBidsCount,
        awaitingReview: awaitingReviewCount || 0,
        pendingReviews: pendingReviewsCount,
        disputed: disputedCount || 0,
        unreadMessages: unreadCount,
        total: awaitingPaymentCount + tasksWithBidsCount + (awaitingReviewCount || 0) + pendingReviewsCount + (disputedCount || 0) + unreadCount,
      };
    },
    enabled: !!userId,
    staleTime: 1000 * 30, // 30 seconds
  });
};
