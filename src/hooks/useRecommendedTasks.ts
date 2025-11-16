import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Task } from "./useTasks";
import { useAuth } from "@/contexts/AuthContext";

interface TaskWithScore extends Task {
  matchScore?: number;
}

export const useRecommendedTasks = (userId?: string | null) => {
  const { rolesLoaded } = useAuth();
  
  // Real-time updates are handled by parent components (MyTasks)
  // No need for duplicate subscription here

  return useQuery({
    queryKey: ['recommended-tasks', userId],
    staleTime: 5 * 60 * 1000, // Keep data fresh for 5 minutes
    gcTime: 30 * 60 * 1000, // Keep in cache for 30 minutes
    refetchOnWindowFocus: false, // Don't refetch when window regains focus
    queryFn: async () => {
      if (!userId) return [];

      // Get task IDs where user has already bid
      const { data: existingBids } = await supabase
        .from('bids')
        .select('task_id')
        .eq('tasker_id', userId);

      const bidTaskIds = existingBids?.map(bid => bid.task_id) || [];

      // Fetch open tasks excluding ones user has bid on and their own tasks
      let query = supabase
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
            eta_days,
            tasker_id
          )
        `)
        .eq('status', 'open')
        .neq('client_id', userId) // Don't recommend user's own tasks
        .order('created_at', { ascending: false })
        .limit(20);

      if (bidTaskIds.length > 0) {
        query = query.not('id', 'in', `(${bidTaskIds.join(',')})`);
      }

      const { data, error } = await query;

      if (error) throw error;

      const tasksWithBidCounts = (data || []).map(task => ({
        ...task,
        bid_count: task.bids?.length || 0
      }));

      // Fetch subcategory names for all tasks
      const uniqueSlugs = [...new Set(
        tasksWithBidCounts
          .map(t => t.category_slug || t.category)
          .filter(Boolean)
      )];
      let subcategoryMap = new Map<string, string>();

      if (uniqueSlugs.length > 0) {
        const { data: subcategories } = await supabase
          .from('service_subcategories')
          .select('slug, name')
          .in('slug', uniqueSlugs);

        subcategories?.forEach(sub => {
          subcategoryMap.set(sub.slug, sub.name);
        });
      }

      // Add subcategory names to tasks
      const tasksWithNames = tasksWithBidCounts.map(task => {
        const slugKey = task.category_slug || task.category;
        return {
          ...task,
          service_subcategories: slugKey ? { name: subcategoryMap.get(slugKey) || task.category || '' } : null
        };
      });

      // Get scores for tasks
      if (tasksWithNames.length === 0) {
        return [];
      }

      try {
        const taskIds = tasksWithNames.map(t => t.id);
        console.log('🎯 Scoring tasks:', taskIds);
        
        const { data: scoreData, error: scoreError } = await supabase.functions.invoke('score-tasks', {
          body: { taskIds }
        });

        console.log('📊 Score response:', { scoreData, scoreError });

        if (scoreError) {
          console.error('❌ Error scoring tasks:', scoreError);
          // Return unscored tasks if scoring fails
          return tasksWithNames as unknown as TaskWithScore[];
        }

        const scores = scoreData?.scores || {};
        console.log('💯 Scores received:', scores);

        // Add scores to tasks and sort by score
        const tasksWithScores: TaskWithScore[] = tasksWithNames.map(task => ({
          ...task,
          completion_evidence: task.completion_evidence as Array<{ notes?: string; fileUrls?: string[] }> | null,
          matchScore: scores[task.id] || 0
        }));

        console.log('📋 Tasks with scores:', tasksWithScores.map(t => ({ id: t.id, title: t.title, score: t.matchScore })));

        // Filter by minimum score threshold (30 points) and sort by score descending
        const MINIMUM_SCORE = 30;
        return tasksWithScores
          .filter(task => (task.matchScore || 0) >= MINIMUM_SCORE)
          .sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0)) as unknown as Task[];
      } catch (err) {
        console.error('❌ Error calling score-tasks function:', err);
        return tasksWithNames as unknown as Task[];
      }
    },
    enabled: !!userId && rolesLoaded,
  });
};
