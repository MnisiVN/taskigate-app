import { useMemo } from 'react';
import { Task } from './useTasks';
import { startOfMonth, isWithinInterval, subMonths, subDays, startOfDay, endOfDay } from 'date-fns';

export const useTaskMetrics = (
  activeTasks: Task[] | undefined,
  pendingTasks: Task[] | undefined,
  completedTasks: Task[] | undefined,
  userId?: string | null
) => {
  return useMemo(() => {
    const now = new Date();
    const startOfThisMonth = startOfMonth(now);
    const startOfLastMonth = startOfMonth(subMonths(now, 1));
    const endOfLastMonth = startOfThisMonth;

    const activeTasksCount = activeTasks?.length || 0;
    const pendingActionsCount = pendingTasks?.length || 0;

    // This month data
    const completedThisMonth = completedTasks?.filter(task => {
      const completedDate = new Date(task.updated_at);
      return isWithinInterval(completedDate, { start: startOfThisMonth, end: now });
    }).length || 0;

    const totalThisMonth = completedTasks
      ?.filter(task => {
        const completedDate = new Date(task.updated_at);
        return isWithinInterval(completedDate, { start: startOfThisMonth, end: now });
      })
      .reduce((sum, task) => sum + Number(task.budget), 0) || 0;

    // Last month data for trends
    const completedLastMonth = completedTasks?.filter(task => {
      const completedDate = new Date(task.updated_at);
      return isWithinInterval(completedDate, { start: startOfLastMonth, end: endOfLastMonth });
    }).length || 0;

    const totalLastMonth = completedTasks
      ?.filter(task => {
        const completedDate = new Date(task.updated_at);
        return isWithinInterval(completedDate, { start: startOfLastMonth, end: endOfLastMonth });
      })
      .reduce((sum, task) => sum + Number(task.budget), 0) || 0;

    // Calculate percentage changes
    const completedTrend = completedLastMonth > 0 
      ? ((completedThisMonth - completedLastMonth) / completedLastMonth) * 100 
      : completedThisMonth > 0 ? 100 : 0;
    
    const earningsTrend = totalLastMonth > 0 
      ? ((totalThisMonth - totalLastMonth) / totalLastMonth) * 100 
      : totalThisMonth > 0 ? 100 : 0;

    // Generate sparkline data for last 7 days
    const completedSparkline = Array.from({ length: 7 }, (_, i) => {
      const dayStart = startOfDay(subDays(now, 6 - i));
      const dayEnd = endOfDay(dayStart);
      return completedTasks?.filter(task => {
        const completedDate = new Date(task.updated_at);
        return isWithinInterval(completedDate, { start: dayStart, end: dayEnd });
      }).length || 0;
    });

    const earningsSparkline = Array.from({ length: 7 }, (_, i) => {
      const dayStart = startOfDay(subDays(now, 6 - i));
      const dayEnd = endOfDay(dayStart);
      return completedTasks?.filter(task => {
        const completedDate = new Date(task.updated_at);
        return isWithinInterval(completedDate, { start: dayStart, end: dayEnd });
      }).reduce((sum, task) => sum + Number(task.budget), 0) || 0;
    });

    const activeSparkline = Array.from({ length: 7 }, (_, i) => {
      // For active tasks, simulate growth pattern (could be enhanced with real data)
      const baseCount = activeTasksCount;
      const variance = Math.floor(Math.random() * 3) - 1;
      return Math.max(0, baseCount + variance);
    });

    const pendingSparkline = Array.from({ length: 7 }, (_, i) => {
      // For pending tasks, simulate variance
      const baseCount = pendingActionsCount;
      const variance = Math.floor(Math.random() * 2);
      return Math.max(0, baseCount + variance - 1);
    });

    return {
      activeTasksCount,
      pendingActionsCount,
      completedThisMonth,
      earningsThisMonth: totalThisMonth,
      totalSpentThisMonth: totalThisMonth,
      completedTrend,
      earningsTrend,
      sparklines: {
        active: activeSparkline,
        pending: pendingSparkline,
        completed: completedSparkline,
        earnings: earningsSparkline,
      },
    };
  }, [activeTasks, pendingTasks, completedTasks, userId]);
};
