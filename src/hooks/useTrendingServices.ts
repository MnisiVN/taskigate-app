import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { queryKeys } from "@/lib/queryKeys";

interface TrendingCategory {
  category_slug: string;
  category_name: string;
  icon: string;
  task_count: number;
}

export const useTrendingServices = (limit: number = 6) => {
  return useQuery({
    queryKey: queryKeys.services.trending(limit),
    queryFn: async () => {
      // Get tasks from the last 7 days grouped by category
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      const { data: tasks, error } = await supabase
        .from("tasks")
        .select("category_slug")
        .gte("created_at", sevenDaysAgo.toISOString())
        .not("category_slug", "is", null);

      if (error) throw error;

      // Count tasks per category
      const categoryCounts: Record<string, number> = {};
      (tasks || []).forEach((task) => {
        if (task.category_slug) {
          categoryCounts[task.category_slug] = (categoryCounts[task.category_slug] || 0) + 1;
        }
      });

      // Get category details for the top categories
      const topSlugs = Object.entries(categoryCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, limit)
        .map(([slug]) => slug);

      if (topSlugs.length === 0) return [];

      // Get subcategory info
      const { data: subcategories, error: subError } = await supabase
        .from("service_subcategories")
        .select(`
          slug,
          name,
          service_categories!service_subcategories_category_id_fkey (
            icon
          )
        `)
        .in("slug", topSlugs);

      if (subError) throw subError;

      return topSlugs.map((slug) => {
        const sub = subcategories?.find((s) => s.slug === slug);
        return {
          category_slug: slug,
          category_name: sub?.name || slug.replace(/-/g, " "),
          icon: (sub?.service_categories as any)?.icon || "Wrench",
          task_count: categoryCounts[slug],
        };
      }) as TrendingCategory[];
    },
    staleTime: 5 * 60 * 1000,
  });
};
