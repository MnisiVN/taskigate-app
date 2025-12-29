import { useMemo } from 'react';
import { startOfMonth, isWithinInterval, subMonths, subDays, startOfDay, endOfDay } from 'date-fns';

interface TaskWithBids {
  id: string;
  status: string;
  updated_at: string;
  created_at: string;
  bids?: Array<{
    id: string;
    amount: number;
    message?: string;
    status: string;
    eta_days?: number;
    tasker_id?: string;
  }>;
  accepted_bid_id?: string;
}

export const useTaskerMetrics = (
  taskerActiveWork: TaskWithBids[] = [],
  taskerPendingBids: TaskWithBids[] = [],
  taskerCompleted: TaskWithBids[] = [],
  userId?: string | null
) => {
  return useMemo(() => {
    if (!userId) {
      return {
        activeTasksCount: 0,
        pendingActionsCount: 0,
        completedThisMonth: 0,
        earningsThisMonth: 0,
        completedTrend: 0,
        earningsTrend: 0,
      };
    }

    const now = new Date();
    const startOfThisMonth = startOfMonth(now);
    const startOfLastMonth = startOfMonth(subMonths(now, 1));
    const endOfLastMonth = startOfThisMonth;

    // Active tasks count (tasks in progress)
    const activeTasksCount = taskerActiveWork.length;

    // Pending actions count (awaiting approval or needs resubmission)
    const pendingActionsCount = taskerActiveWork.filter(task => 
      task.status === 'awaiting_review' || task.status === 'amendment_approved'
    ).length;

    // Completed this month
    const completedThisMonth = taskerCompleted.filter(task => {
      const completedDate = new Date(task.updated_at);
      return isWithinInterval(completedDate, { start: startOfThisMonth, end: now });
    }).length;

    // Earnings this month - calculate from accepted bid amounts
    const earningsThisMonth = taskerCompleted
      .filter(task => {
        const completedDate = new Date(task.updated_at);
        return isWithinInterval(completedDate, { start: startOfThisMonth, end: now });
      })
      .reduce((sum, task) => {
        const acceptedBid = task.bids?.find(
          bid => bid.id === task.accepted_bid_id && bid.tasker_id === userId
        );
        return sum + (acceptedBid ? Number(acceptedBid.amount) : 0);
      }, 0);

    // Last month data for trends
    const completedLastMonth = taskerCompleted.filter(task => {
      const completedDate = new Date(task.updated_at);
      return isWithinInterval(completedDate, { start: startOfLastMonth, end: endOfLastMonth });
    }).length;

    const earningsLastMonth = taskerCompleted
      .filter(task => {
        const completedDate = new Date(task.updated_at);
        return isWithinInterval(completedDate, { start: startOfLastMonth, end: endOfLastMonth });
      })
      .reduce((sum, task) => {
        const acceptedBid = task.bids?.find(
          bid => bid.id === task.accepted_bid_id && bid.tasker_id === userId
        );
        return sum + (acceptedBid ? Number(acceptedBid.amount) : 0);
      }, 0);

    // Calculate percentage changes
    const completedTrend = completedLastMonth > 0 
      ? ((completedThisMonth - completedLastMonth) / completedLastMonth) * 100 
      : completedThisMonth > 0 ? 100 : 0;
    
    const earningsTrend = earningsLastMonth > 0 
      ? ((earningsThisMonth - earningsLastMonth) / earningsLastMonth) * 100 
      : earningsThisMonth > 0 ? 100 : 0;

    // Generate sparkline data for last 7 days
    const completedSparkline = Array.from({ length: 7 }, (_, i) => {
      const dayStart = startOfDay(subDays(now, 6 - i));
      const dayEnd = endOfDay(dayStart);
      return taskerCompleted.filter(task => {
        const completedDate = new Date(task.updated_at);
        return isWithinInterval(completedDate, { start: dayStart, end: dayEnd });
      }).length;
    });

    const earningsSparkline = Array.from({ length: 7 }, (_, i) => {
      const dayStart = startOfDay(subDays(now, 6 - i));
      const dayEnd = endOfDay(dayStart);
      return taskerCompleted
        .filter(task => {
          const completedDate = new Date(task.updated_at);
          return isWithinInterval(completedDate, { start: dayStart, end: dayEnd });
        })
        .reduce((sum, task) => {
          const acceptedBid = task.bids?.find(
            bid => bid.id === task.accepted_bid_id && bid.tasker_id === userId
          );
          return sum + (acceptedBid ? Number(acceptedBid.amount) : 0);
        }, 0);
    });

    const activeSparkline = Array.from({ length: 7 }, (_, i) => {
      const baseCount = activeTasksCount;
      const variance = Math.floor(Math.random() * 3) - 1;
      return Math.max(0, baseCount + variance);
    });

    const pendingSparkline = Array.from({ length: 7 }, (_, i) => {
      const baseCount = pendingActionsCount;
      const variance = Math.floor(Math.random() * 2);
      return Math.max(0, baseCount + variance - 1);
    });

    return {
      activeTasksCount,
      pendingActionsCount,
      completedThisMonth,
      earningsThisMonth,
      completedTrend,
      earningsTrend,
      sparklines: {
        active: activeSparkline,
        pending: pendingSparkline,
        completed: completedSparkline,
        earnings: earningsSparkline,
      },
    };
  }, [taskerActiveWork, taskerPendingBids, taskerCompleted, userId]);
};
