import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function useSimilarTasks(taskId: string, categorySlug: string | null | undefined, limit = 4) {
  return useQuery({
    queryKey: ["similar-tasks", taskId, categorySlug],
    queryFn: async () => {
      if (!categorySlug) return [];
      
      // Get the category_id from the subcategory
      const { data: subcategory } = await supabase
        .from("service_subcategories")
        .select("category_id")
        .eq("slug", categorySlug)
        .single();
      
      if (!subcategory) return [];
      
      // Fetch tasks in the same category that are open
      const { data, error } = await supabase
        .from("tasks")
        .select(`
          id,
          title,
          description,
          budget,
          min_budget,
          max_budget,
          budget_type,
          hourly_rate,
          estimated_hours,
          location,
          location_type,
          is_urgent,
          category_slug,
          attachments,
          created_at,
          status
        `)
        .neq("id", taskId) // Exclude current task
        .eq("status", "open")
        .not("category_slug", "is", null)
        .order("created_at", { ascending: false })
        .limit(20); // Get more initially to filter
      
      if (error) throw error;
      
      // Filter by same category (via subcategory's category_id)
      const subcategorySlugs = await supabase
        .from("service_subcategories")
        .select("slug")
        .eq("category_id", subcategory.category_id);
      
      const sameCategorySlugs = new Set(subcategorySlugs.data?.map(s => s.slug) || []);
      
      const filtered = data
        ?.filter(t => t.category_slug && sameCategorySlugs.has(t.category_slug))
        .slice(0, limit) || [];
      
      return filtered;
    },
    enabled: !!taskId && !!categorySlug,
    staleTime: 60000,
  });
}
