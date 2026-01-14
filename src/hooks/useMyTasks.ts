import { useEffect } from "react";
import { useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Task } from "./useTasks";
import { useRealtimeSubscription } from "./useRealtimeSubscription";
import { useRecommendedTasks } from "./useRecommendedTasks";
import { CACHE_TASK } from "@/lib/cacheConfig";

export const useMyTasks = (userId?: string | null) => {
  const { data: recommendedTasks } = useRecommendedTasks({
    userId,
    isAuthenticated: !!userId,
    isLoading: false
  });
  
  // Set up real-time subscription for task updates
  useRealtimeSubscription({
    table: 'tasks',
    queryKeys: [['my-tasks', userId], ['recommended-tasks', userId]],
    enabled: !!userId,
  });

  // Set up real-time subscription for bid updates
  useRealtimeSubscription({
    table: 'bids',
    queryKeys: [['my-tasks', userId], ['recommended-tasks', userId]],
    enabled: !!userId,
  });

  // Set up real-time subscription for escrow updates
  useRealtimeSubscription({
    table: 'escrows',
    queryKeys: [['my-tasks', userId]],
    enabled: !!userId,
  });

  // Set up real-time subscription for amendment updates
  useRealtimeSubscription({
    table: 'amendments',
    queryKeys: [['my-tasks', userId]],
    enabled: !!userId,
  });

  const queryClient = useQueryClient();

  // Cache validation: detect and remove wrongly-shaped cached data (e.g., from old prefetcher)
  // The correct shape is an object with 'all', 'posted', etc. arrays, NOT a raw array
  useEffect(() => {
    if (!userId) return;
    const cached = queryClient.getQueryData(['my-tasks', userId]);
    if (cached && (Array.isArray(cached) || typeof cached !== 'object' || !('all' in (cached as object)))) {
      console.warn('[useMyTasks] Removing invalid cached data shape');
      queryClient.removeQueries({ queryKey: ['my-tasks', userId], exact: true });
    }
  }, [userId, queryClient]);

  const query = useQuery({
    queryKey: ['my-tasks', userId],
    ...CACHE_TASK,
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
    retry: 2,
    queryFn: async () => {
      if (!userId) return { posted: [], withBids: [], assigned: [], completed: [], all: [] };

      // Helper function to add bid counts efficiently (count from bids array)
      const addBidCounts = (tasks: any[]) => {
        return tasks.map(task => ({
          ...task,
          bid_count: task.bids?.length || 0
        }));
      };

      // Fetch all data in parallel for better performance
      const [
        { data: postedTasks, error: postedError },
        { data: myBids, error: myBidsError },
        { data: myAcceptedBids, error: myAcceptedBidsError }
      ] = await Promise.all([
        // Tasks posted by user (client role)
        supabase
          .from('tasks')
          .select(`
            *,
            profiles:client_id (
              first_name,
              last_name,
              avatar_url
            ),
            bids!bids_task_id_tasks_fkey (
              id,
              amount,
              message,
              status,
              tasker_id,
              profiles:tasker_id (
                first_name,
                last_name,
                avatar_url
              )
            )
          `)
          .eq('client_id', userId)
          .order('updated_at', { ascending: false }),

        // Bids placed by user
        supabase
          .from('bids')
          .select('task_id')
          .eq('tasker_id', userId),

        // Accepted bids for user
        supabase
          .from('bids')
          .select('id, task_id')
          .eq('tasker_id', userId)
          .eq('status', 'accepted')
      ]);

      if (postedError) throw postedError;
      if (myBidsError) throw myBidsError;
      if (myAcceptedBidsError) throw myAcceptedBidsError;

      const postedWithCounts = addBidCounts(postedTasks || []);
      const taskIdsWithMyBids = myBids?.map(bid => bid.task_id) || [];
      const acceptedBidIds = myAcceptedBids?.map(bid => bid.id) || [];

      // Fetch subcategory names for posted tasks - use category_slug field
      const postedSlugs = [...new Set(postedWithCounts
        .map((t: any) => t.category_slug)
        .filter(Boolean)
      )];
      let subcategoryMap = new Map<string, string>();

      if (postedSlugs.length > 0) {
        const { data: subcategories } = await supabase
          .from('service_subcategories')
          .select('slug, name')
          .in('slug', postedSlugs);

        subcategories?.forEach(sub => {
          subcategoryMap.set(sub.slug, sub.name);
        });
      }

      // Add subcategory names to posted tasks
      const postedWithNames = postedWithCounts.map((task: any) => {
        const name = subcategoryMap.get(task.category_slug) || task.category || 'Uncategorized';
        return {
          ...task,
          service_subcategories: { name }
        };
      });

      // Fetch tasks with bids and assigned tasks in parallel
      const parallelQueries = [];

      if (taskIdsWithMyBids.length > 0) {
        parallelQueries.push(
          supabase
            .from('tasks')
            .select(`
              *,
              profiles:client_id (
                first_name,
                last_name,
                avatar_url
              ),
              bids!bids_task_id_tasks_fkey (
                id,
                amount,
                message,
                status,
                tasker_id,
                profiles:tasker_id (
                  first_name,
                  last_name,
                  avatar_url
                )
              )
            `)
            .in('id', taskIdsWithMyBids)
            .order('updated_at', { ascending: false })
        );
      } else {
        parallelQueries.push(Promise.resolve({ data: [], error: null }));
      }

      if (acceptedBidIds.length > 0) {
        parallelQueries.push(
          supabase
            .from('tasks')
            .select(`
              *,
              profiles:client_id (
                first_name,
                last_name,
                avatar_url
              ),
              bids!bids_task_id_tasks_fkey (
                id,
                amount,
                message,
                status,
                tasker_id,
                profiles:tasker_id (
                  first_name,
                  last_name,
                  avatar_url
                )
              )
            `)
            .in('accepted_bid_id', acceptedBidIds)
            .order('updated_at', { ascending: false })
        );
      } else {
        parallelQueries.push(Promise.resolve({ data: [], error: null }));
      }

      // Get all task IDs for completed tasks query
      const allTaskIds = [
        ...(postedTasks?.map(t => t.id) || []),
        ...taskIdsWithMyBids,
        ...(myAcceptedBids?.map(bid => bid.task_id) || [])
      ];

      if (allTaskIds.length > 0) {
        parallelQueries.push(
          supabase
            .from('tasks')
            .select(`
              *,
              profiles:client_id (
                first_name,
                last_name,
                avatar_url
              ),
              bids!bids_task_id_tasks_fkey (
                id,
                amount,
                message,
                status,
                tasker_id,
                profiles:tasker_id (
                  first_name,
                  last_name,
                  avatar_url
                )
              )
            `)
            .in('id', allTaskIds)
            .eq('status', 'completed')
            .order('updated_at', { ascending: false })
        );
      } else {
        parallelQueries.push(Promise.resolve({ data: [], error: null }));
      }

      // Fetch escrow data for both client's posted tasks and tasker's assigned tasks
      const allTaskIdsForEscrow = [
        ...postedWithCounts.filter(task => task.accepted_bid_id).map(t => t.id),
        ...(myAcceptedBids?.map(bid => bid.task_id) || [])
      ].filter((id, index, self) => self.indexOf(id) === index); // Remove duplicates

      if (allTaskIdsForEscrow.length > 0) {
        parallelQueries.push(
          supabase
            .from('escrows')
            .select('ref_id, status')
            .eq('ref_type', 'task')
            .in('ref_id', allTaskIdsForEscrow)
        );
      } else {
        parallelQueries.push(Promise.resolve({ data: [], error: null }));
      }

      const [
        { data: bidTasks, error: bidTasksError },
        { data: assigned, error: assignedTasksError },
        { data: completed, error: completedError },
        { data: escrows, error: escrowError }
      ] = await Promise.all(parallelQueries);

      if (bidTasksError) throw bidTasksError;
      if (assignedTasksError) throw assignedTasksError;
      if (completedError) throw completedError;

      const tasksWithMyBids = addBidCounts(bidTasks || []) as unknown as Task[];
      const assignedTasks = addBidCounts(assigned || []) as unknown as Task[];
      const completedTasks = addBidCounts(completed || []) as unknown as Task[];

      // Fetch subcategory names for all other tasks - use category_slug field
      const allOtherTasks = [...tasksWithMyBids, ...assignedTasks, ...completedTasks];
      const otherSlugs = [...new Set(allOtherTasks
        .map((t: any) => t.category_slug)
        .filter(Boolean)
      )];

      if (otherSlugs.length > 0) {
        const { data: subcategories } = await supabase
          .from('service_subcategories')
          .select('slug, name')
          .in('slug', otherSlugs);

        subcategories?.forEach(sub => {
          subcategoryMap.set(sub.slug, sub.name);
        });
      }

      // Add subcategory names to all tasks
      const tasksWithMyBidsNamed = tasksWithMyBids.map((task: any) => {
        const name = subcategoryMap.get(task.category_slug) || task.category || 'Uncategorized';
        return {
          ...task,
          service_subcategories: { name }
        };
      });

      const assignedTasksNamed = assignedTasks.map((task: any) => {
        const name = subcategoryMap.get(task.category_slug) || task.category || 'Uncategorized';
        return {
          ...task,
          service_subcategories: { name }
        };
      });

      const completedTasksNamed = completedTasks.map((task: any) => {
        const name = subcategoryMap.get(task.category_slug) || task.category || 'Uncategorized';
        return {
          ...task,
          service_subcategories: { name }
        };
      });

      // Build escrow map
      const escrowDataMap = new Map();
      escrows?.forEach((escrow: any) => {
        escrowDataMap.set(escrow.ref_id, escrow.status);
      });

      // Combine all unique tasks
      const allUniqueTasks = [
        ...postedWithNames,
        ...tasksWithMyBidsNamed,
        ...assignedTasksNamed
      ].filter((task, index, self) =>
        index === self.findIndex(t => t.id === task.id)
      );

      // Client-specific tabs
      const clientReviewBids = postedWithNames.filter((task: any) =>
        task.status === 'open' && task.bids && task.bids.length > 0
      );

      const clientApproveCompletion = postedWithNames.filter((task: any) =>
        task.status === 'awaiting_review'
      );

      const clientOpen = postedWithNames.filter((task: any) =>
        task.status === 'open' && (!task.bids || task.bids.length === 0)
      );

      const clientPendingPayment = postedWithNames.filter((task: any) =>
        task.status === 'assigned_not_funded' || 
        (task.status === 'assigned' && escrowDataMap.get(task.id) !== 'escrow_funded')
      );

      const clientAwaitingStart = postedWithNames.filter((task: any) =>
        task.status === 'assigned_funded' ||
        task.status === 'funded' ||
        (task.status === 'assigned' && escrowDataMap.get(task.id) === 'escrow_funded')
      );

      const clientInProgress = postedWithNames.filter((task: any) =>
        !['completed', 'disputed', 'cancelled', 'cancelled_pending_refund'].includes(task.status)
      );

      const clientDisputed = postedWithNames.filter((task: any) =>
        task.status === 'disputed'
      );

      const clientIssueRaised = postedWithNames.filter((task: any) =>
        task.status === 'issue_raised'
      );

      const clientEscalated = postedWithNames.filter((task: any) =>
        task.status === 'escalated'
      );

      const clientCompleted = postedWithNames.filter((task: any) =>
        task.status === 'completed'
      );

      // Tasker-specific tabs
      const taskerPendingBids = tasksWithMyBidsNamed.filter((task: any) =>
        task.bids?.some((bid: any) => bid.tasker_id === userId && bid.status === 'pending')
      );

      const taskerAwaitingPayment = assignedTasksNamed.filter((task: any) =>
        task.status === 'assigned_not_funded' ||
        (task.status === 'assigned' && 
          (!escrowDataMap.has(task.id) || escrowDataMap.get(task.id) === 'pending_deposit'))
      );

      const taskerReadyToStart = assignedTasksNamed.filter((task: any) =>
        task.status === 'assigned_funded' ||
        task.status === 'funded' ||
        (task.status === 'assigned' && escrowDataMap.get(task.id) === 'escrow_funded')
      );

      const taskerActiveWork = assignedTasksNamed.filter((task: any) =>
        task.status === 'in_progress' || task.status === 'amendment_approved'
      );

      const taskerAwaitingApproval = assignedTasksNamed.filter((task: any) =>
        task.status === 'awaiting_review'
      );

      const taskerDisputed = assignedTasksNamed.filter((task: any) =>
        task.status === 'disputed'
      );

      const taskerIssueRaised = assignedTasksNamed.filter((task: any) =>
        task.status === 'issue_raised'
      );

      const taskerEscalated = assignedTasksNamed.filter((task: any) =>
        task.status === 'escalated'
      );

      const taskerCompleted = assignedTasksNamed.filter((task: any) =>
        task.status === 'completed'
      );

      return {
        posted: postedWithNames as unknown as Task[] || [],
        withBids: tasksWithMyBidsNamed,
        assigned: assignedTasksNamed,
        completed: completedTasksNamed,
        all: allUniqueTasks,
        // Client tabs
        clientReviewBids,
        clientApproveCompletion,
        clientOpen,
        clientPendingPayment,
        clientAwaitingStart,
        clientInProgress,
        clientDisputed,
        clientIssueRaised,
        clientEscalated,
        clientCompleted,
        // Tasker tabs
        taskerRecommended: recommendedTasks || [],
        taskerPendingBids,
        taskerAwaitingPayment,
        taskerReadyToStart,
        taskerActiveWork,
        taskerAwaitingApproval,
        taskerDisputed,
        taskerIssueRaised,
        taskerEscalated,
        taskerCompleted,
      };
    },
    enabled: !!userId,
  });

  // Ensure we revalidate when the app comes back online (important when cache was empty while offline/paused)
  useEffect(() => {
    const handleBackOnline = () => {
      if (!userId) return;
      queryClient.invalidateQueries({ queryKey: ['my-tasks', userId] });
      queryClient.invalidateQueries({ queryKey: ['recommended-tasks', userId] });
    };

    window.addEventListener('app:back-online', handleBackOnline);
    return () => window.removeEventListener('app:back-online', handleBackOnline);
  }, [queryClient, userId]);

  return query;
};

