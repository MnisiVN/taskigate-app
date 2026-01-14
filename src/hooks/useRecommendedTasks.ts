import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Task } from "./useTasks";

interface TaskWithScore extends Task {
  matchScore?: number;
}

interface ServiceArea {
  id: string;
  subcategory_id: number;
  location: string;
  subcategory_slug?: string;
}

interface TaskerSkill {
  id: string;
  subcategory_id: number;
  subcategory_slug?: string;
}

export interface UseRecommendedTasksOptions {
  userId?: string | null;
  userLocation?: string | null;
  isAuthenticated?: boolean;
  isLoading?: boolean;
}

export const useRecommendedTasks = (options: UseRecommendedTasksOptions) => {
  const { userId, userLocation = null, isAuthenticated = false, isLoading = false } = options;
  
  return useQuery({
    queryKey: ['recommended-tasks', userId],
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      // Ensure user is authenticated before calling edge function
      if (!userId || !isAuthenticated) return [];

      // Fetch tasker's service areas with subcategory info
      const { data: serviceAreas } = await supabase
        .from('tasker_service_areas')
        .select(`
          id,
          subcategory_id,
          location,
          service_subcategories:subcategory_id (slug)
        `)
        .eq('tasker_id', userId)
        .eq('is_active', true);

      const taskerServiceAreas: ServiceArea[] = (serviceAreas || []).map(sa => ({
        id: sa.id,
        subcategory_id: sa.subcategory_id,
        location: sa.location,
        subcategory_slug: (sa.service_subcategories as any)?.slug
      }));

      // Fetch tasker's skills with subcategory info
      const { data: skills } = await supabase
        .from('tasker_skills')
        .select(`
          id,
          subcategory_id,
          service_subcategories:subcategory_id (slug)
        `)
        .eq('tasker_id', userId);

      const taskerSkills: TaskerSkill[] = (skills || []).map(s => ({
        id: s.id,
        subcategory_id: s.subcategory_id,
        subcategory_slug: (s.service_subcategories as any)?.slug
      }));

      // Get tasker's location from passed options
      const taskerLocation = userLocation || '';

      // Get task IDs where user has already bid
      const { data: existingBids } = await supabase
        .from('bids')
        .select('task_id')
        .eq('tasker_id', userId);

      const bidTaskIds = existingBids?.map(bid => bid.task_id) || [];

      // Fetch open tasks excluding ones user has bid on and their own tasks
      // Increased limit to get more candidates for scoring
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
        .neq('client_id', userId)
        .order('created_at', { ascending: false })
        .limit(50);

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
        console.log('🎯 Scoring tasks:', taskIds.length);
        
        const { data: scoreData, error: scoreError } = await supabase.functions.invoke('score-tasks', {
          body: { 
            taskIds,
            taskerLocation,
            taskerServiceAreas,
            taskerSkills
          }
        });

        console.log('📊 Score response received');

        if (scoreError) {
          console.error('❌ Error scoring tasks:', scoreError);
          return tasksWithNames as unknown as TaskWithScore[];
        }

        const scores = scoreData?.scores || {};

        // Add scores to tasks and sort by score
        const tasksWithScores: TaskWithScore[] = tasksWithNames.map(task => ({
          ...task,
          completion_evidence: task.completion_evidence as Array<{ notes?: string; fileUrls?: string[] }> | null,
          matchScore: scores[task.id] || 0
        }));

        // Filter by minimum score threshold (50%) and sort by score descending
        const MINIMUM_SCORE = 50;
        return tasksWithScores
          .filter(task => (task.matchScore || 0) >= MINIMUM_SCORE)
          .sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0)) as unknown as Task[];
      } catch (err) {
        console.error('❌ Error calling score-tasks function:', err);
        return tasksWithNames as unknown as Task[];
      }
    },
    enabled: !!userId && isAuthenticated && !isLoading,
  });
};
