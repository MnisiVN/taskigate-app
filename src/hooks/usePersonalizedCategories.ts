import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { CACHE_PROFILE } from "@/lib/cacheConfig";

interface PersonalizedCategory {
  id: number;
  name: string;
  slug: string;
  icon: string;
  reason: 'frequent' | 'recent' | 'popular';
  taskCount?: number;
}

export const usePersonalizedCategories = (userId: string | undefined, limit: number = 6) => {
  return useQuery({
    queryKey: ['personalized-categories', userId, limit],
    queryFn: async (): Promise<PersonalizedCategory[]> => {
      // Get user's task history with categories
      const { data: userTasks, error: tasksError } = await supabase
        .from('tasks')
        .select(`
          category_slug,
          created_at,
          service_subcategories!tasks_category_slug_fkey (
            category_id,
            service_categories!service_subcategories_category_id_fkey (
              id,
              name,
              slug,
              icon
            )
          )
        `)
        .eq('client_id', userId!)
        .order('created_at', { ascending: false })
        .limit(50);

      if (tasksError) throw tasksError;

      // Count category frequency from user's tasks
      const categoryFrequency = new Map<number, { 
        category: PersonalizedCategory; 
        count: number;
        lastUsed: Date;
      }>();

      userTasks?.forEach((task: any) => {
        const subcategory = task.service_subcategories;
        if (subcategory?.service_categories) {
          const cat = subcategory.service_categories;
          const existing = categoryFrequency.get(cat.id);
          if (existing) {
            existing.count += 1;
          } else {
            categoryFrequency.set(cat.id, {
              category: {
                id: cat.id,
                name: cat.name,
                slug: cat.slug,
                icon: cat.icon,
                reason: 'frequent',
                taskCount: 1
              },
              count: 1,
              lastUsed: new Date(task.created_at)
            });
          }
        }
      });

      // Sort by frequency and get top categories
      const sortedUserCategories = Array.from(categoryFrequency.values())
        .sort((a, b) => b.count - a.count)
        .slice(0, limit)
        .map(item => ({
          ...item.category,
          taskCount: item.count,
          reason: item.count >= 3 ? 'frequent' as const : 'recent' as const
        }));

      // If user has enough history, return personalized categories
      if (sortedUserCategories.length >= limit) {
        return sortedUserCategories;
      }

      // Fill remaining slots with popular categories
      const { data: popularCategories, error: popError } = await supabase
        .from('service_categories')
        .select('id, name, slug, icon')
        .eq('is_active', true)
        .order('sort_order', { ascending: true })
        .limit(limit * 2); // Get extra to filter out duplicates

      if (popError) throw popError;

      const userCategoryIds = new Set(sortedUserCategories.map(c => c.id));
      const additionalCategories = (popularCategories || [])
        .filter(cat => !userCategoryIds.has(cat.id))
        .slice(0, limit - sortedUserCategories.length)
        .map(cat => ({
          ...cat,
          reason: 'popular' as const
        }));

      return [...sortedUserCategories, ...additionalCategories];
    },
    enabled: !!userId,
    ...CACHE_PROFILE,
  });
};
