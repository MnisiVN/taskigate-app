import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { startOfMonth, endOfMonth } from "date-fns";

export const useTaskerMonthlyStats = (userId: string | undefined) => {
  return useQuery({
    queryKey: ["tasker-monthly-stats", userId],
    queryFn: async () => {
      if (!userId) return null;

      const now = new Date();
      const monthStart = startOfMonth(now).toISOString();
      const monthEnd = endOfMonth(now).toISOString();

      // Get completed tasks this month where user is the tasker
      const { data: completedTasks, error: tasksError } = await supabase
        .from("bids")
        .select(`
          id,
          amount,
          task_id,
          tasks!bids_task_id_tasks_fkey (
            id,
            status,
            updated_at
          )
        `)
        .eq("tasker_id", userId)
        .eq("status", "accepted");

      if (tasksError) throw tasksError;

      // Filter to tasks completed this month
      const completedThisMonth = completedTasks?.filter(bid => {
        const task = bid.tasks as any;
        return task?.status === 'completed' && 
               new Date(task.updated_at) >= new Date(monthStart) &&
               new Date(task.updated_at) <= new Date(monthEnd);
      }) || [];

      // Get reviews received this month
      const { data: reviewsReceived, error: reviewsError } = await supabase
        .from("reviews")
        .select("rating")
        .eq("ratee_id", userId)
        .gte("created_at", monthStart)
        .lte("created_at", monthEnd);

      if (reviewsError) throw reviewsError;

      // Calculate earnings from wallet ledger
      const { data: wallet } = await supabase
        .from("wallets")
        .select("id")
        .eq("user_id", userId)
        .single();

      let earningsThisMonth = 0;
      if (wallet) {
        const { data: ledgerEntries } = await supabase
          .from("wallet_ledger")
          .select("amount")
          .eq("wallet_id", wallet.id)
          .eq("status", "posted")
          .eq("direction", "IN")
          .in("type", ["release", "top_up", "refund"])
          .gte("occurred_at", monthStart)
          .lte("occurred_at", monthEnd);

        earningsThisMonth = ledgerEntries?.reduce((sum, entry) => sum + entry.amount, 0) || 0;
      }

      const avgRating = reviewsReceived?.length
        ? (reviewsReceived.reduce((sum, r) => sum + r.rating, 0) / reviewsReceived.length).toFixed(1)
        : null;

      return {
        tasksCompleted: completedThisMonth.length,
        earningsThisMonth,
        avgRatingReceived: avgRating,
        reviewsCount: reviewsReceived?.length || 0,
      };
    },
    enabled: !!userId,
    staleTime: 1000 * 60 * 5,
  });
};
