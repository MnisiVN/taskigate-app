import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { startOfMonth, endOfMonth, format, addMonths } from "date-fns";
import { tradeSafeClient } from "@/lib/tradeSafeClient";

export const useTaskerMonthlyStats = (userId: string | undefined) => {
  const now = new Date();
  const monthStart = startOfMonth(now);
  const nextMonthStart = startOfMonth(addMonths(now, 1));
  const monthKey = format(now, "yyyy-MM");

  return useQuery({
    queryKey: ["tasker-monthly-stats", userId, monthKey],
    queryFn: async () => {
      if (!userId) return null;

      const monthStartISO = monthStart.toISOString();
      const nextMonthStartISO = nextMonthStart.toISOString();

      // 1. Get tasks that were TRULY completed this month using task_status_history
      const { data: completionEvents, error: historyError } = await supabase
        .from("task_status_history")
        .select("task_id")
        .eq("status", "completed")
        .gte("changed_at", monthStartISO)
        .lt("changed_at", nextMonthStartISO);

      if (historyError) {
        console.error("Error fetching task_status_history:", historyError);
        throw historyError;
      }

      // Deduplicate task IDs
      const completedTaskIds = [...new Set(completionEvents?.map(e => e.task_id) || [])];

      // 2. Filter to tasks where this user was the tasker (via accepted bid)
      let tasksCompleted = 0;
      let escrowBasedEarnings = 0;
      
      if (completedTaskIds.length > 0) {
        const { data: taskerTasks, error: tasksError } = await supabase
          .from("tasks")
          .select(`
            id,
            bids!fk_tasks_accepted_bid!inner (
              tasker_id
            )
          `)
          .in("id", completedTaskIds)
          .eq("bids.tasker_id", userId);

        if (tasksError) {
          console.error("Error fetching tasker tasks:", tasksError);
        } else {
          tasksCompleted = taskerTasks?.length || 0;
          
          // Get task IDs for escrow lookup
          const taskerTaskIds = taskerTasks?.map(t => t.id) || [];
          
          if (taskerTaskIds.length > 0) {
            // Fetch escrow data for these tasks to get accurate amounts with fees
            const { data: escrows, error: escrowError } = await supabase
              .from("escrows")
              .select("ref_id, amount, platform_fee_percent")
              .eq("ref_type", "task")
              .eq("payee_id", userId)
              .in("ref_id", taskerTaskIds);

            if (escrowError) {
              console.error("Error fetching escrows:", escrowError);
            } else {
              // Calculate net earnings (escrow amount - platform fee for each task)
              escrowBasedEarnings = escrows?.reduce((sum, escrow) => {
                const amount = Number(escrow.amount || 0);
                const feePercent = Number(escrow.platform_fee_percent || 0);
                const netAmount = amount * (1 - feePercent / 100);
                return sum + netAmount;
              }, 0) || 0;
            }
          }
        }
      }

      // 3. Get reviews received this month
      const { data: reviewsReceived, error: reviewsError } = await supabase
        .from("reviews")
        .select("rating")
        .eq("ratee_id", userId)
        .gte("created_at", monthStartISO)
        .lt("created_at", nextMonthStartISO);

      if (reviewsError) {
        console.error("Error fetching reviews:", reviewsError);
      }

      // 4. Calculate earnings from wallet ledger with robust date handling
      let earningsThisMonth = 0;
      let usedFallback = false;

      try {
        const { data: wallet } = await supabase
          .from("wallets")
          .select("id")
          .eq("user_id", userId)
          .single();

        if (wallet) {
          const { data: ledgerEntries, error: ledgerError } = await supabase
            .from("wallet_ledger")
            .select("amount, occurred_at, created_at")
            .eq("wallet_id", wallet.id)
            .eq("status", "posted")
            .eq("direction", "IN")
            .in("type", ["release", "top_up", "refund"]);

          if (ledgerError) {
            console.error("Error fetching ledger entries:", ledgerError);
            throw ledgerError;
          }

          // Filter entries by the effective date (occurred_at or created_at)
          const monthEntries = (ledgerEntries || []).filter(entry => {
            const entryDate = new Date(entry.occurred_at || entry.created_at);
            return entryDate >= monthStart && entryDate < nextMonthStart;
          });

          earningsThisMonth = monthEntries.reduce((sum, entry) => sum + Number(entry.amount), 0);
        }
      } catch (err) {
        console.warn("Ledger query failed, will try TradeSafe fallback");
      }

      // 5. Fallback to TradeSafe if ledger returned 0 or failed
      if (earningsThisMonth === 0) {
        try {
          const { data: profile } = await supabase
            .from("profiles")
            .select("tradesafe_token_id")
            .eq("user_id", userId)
            .single();

          if (profile?.tradesafe_token_id) {
            const statement = await tradeSafeClient.getStatement(profile.tradesafe_token_id, 100);
            
            // Filter statement entries by date and credit types
            const monthCredits = statement.filter(entry => {
              const entryDate = new Date(entry.createdAt || entry.date);
              const isInMonth = entryDate >= monthStart && entryDate < nextMonthStart;
              const isCreditType = ['CREDIT', 'RELEASE', 'PAYOUT', 'DEPOSIT'].includes(entry.type?.toUpperCase());
              return isInMonth && isCreditType;
            });

            const tradeSafeEarnings = monthCredits.reduce((sum, entry) => sum + Number(entry.amount), 0);
            if (tradeSafeEarnings > 0) {
              earningsThisMonth = tradeSafeEarnings;
              usedFallback = true;
            }
          }
        } catch (err) {
          console.warn("TradeSafe fallback also failed:", err);
        }
      }

      const avgRating = reviewsReceived?.length
        ? (reviewsReceived.reduce((sum, r) => sum + r.rating, 0) / reviewsReceived.length).toFixed(1)
        : null;

      // Use escrow-based earnings as primary (accurately reflects actual payouts with fees deducted)
      // Fall back to ledger/TradeSafe earnings only if escrow-based is 0
      const finalEarnings = escrowBasedEarnings > 0 ? escrowBasedEarnings : earningsThisMonth;

      return {
        tasksCompleted,
        earningsThisMonth: finalEarnings,
        avgRatingReceived: avgRating,
        reviewsCount: reviewsReceived?.length || 0,
        usedFallback: escrowBasedEarnings === 0 && usedFallback,
      };
    },
    enabled: !!userId,
    staleTime: 1000 * 60 * 5,
  });
};
