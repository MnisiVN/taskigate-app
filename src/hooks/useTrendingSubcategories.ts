import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface TrendingSubcategory {
  slug: string;
  name: string;
  image_url: string | null;
  icon: string;
  task_count: number;
  category_name: string;
}

export const useTrendingSubcategories = (limit: number = 6) => {
  return useQuery({
    queryKey: ["trending-subcategories", limit],
    queryFn: async () => {
      // Get tasks from the last 14 days grouped by subcategory
      const fourteenDaysAgo = new Date();
      fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);

      const { data: tasks, error } = await supabase
        .from("tasks")
        .select("category_slug")
        .gte("created_at", fourteenDaysAgo.toISOString())
        .not("category_slug", "is", null);

      if (error) throw error;

      // Count tasks per subcategory
      const subcategoryCounts: Record<string, number> = {};
      (tasks || []).forEach((task) => {
        if (task.category_slug) {
          subcategoryCounts[task.category_slug] = (subcategoryCounts[task.category_slug] || 0) + 1;
        }
      });

      // Get top trending slugs
      const trendingSlugs = Object.entries(subcategoryCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, limit)
        .map(([slug]) => slug);

      // Fetch all subcategories with their category info
      const { data: subcategories, error: subError } = await supabase
        .from("service_subcategories")
        .select("slug, name, image_url, category_id")
        .eq("is_active", true);

      if (subError) throw subError;

      // Fetch categories for icons
      const { data: categories } = await supabase
        .from("service_categories")
        .select("id, name, icon")
        .eq("is_active", true);

      const categoryMap = new Map(categories?.map(c => [c.id, c]) || []);

      // Build result from trending first
      const result: TrendingSubcategory[] = [];
      const usedSlugs = new Set<string>();

      // Add trending subcategories first
      for (const slug of trendingSlugs) {
        const sub = subcategories?.find((s) => s.slug === slug);
        if (sub) {
          const category = categoryMap.get(sub.category_id);
          result.push({
            slug: sub.slug,
            name: sub.name,
            image_url: sub.image_url,
            icon: category?.icon || "Wrench",
            task_count: subcategoryCounts[slug] || 0,
            category_name: category?.name || "",
          });
          usedSlugs.add(slug);
        }
      }

      // Fill remaining slots with popular subcategories that have images
      if (result.length < limit && subcategories) {
        const remaining = subcategories
          .filter((s) => !usedSlugs.has(s.slug) && s.image_url)
          .slice(0, limit - result.length);

        for (const sub of remaining) {
          const category = categoryMap.get(sub.category_id);
          result.push({
            slug: sub.slug,
            name: sub.name,
            image_url: sub.image_url,
            icon: category?.icon || "Wrench",
            task_count: 0,
            category_name: category?.name || "",
          });
          usedSlugs.add(sub.slug);
        }
      }

      // If still not enough, add any subcategories
      if (result.length < limit && subcategories) {
        const remaining = subcategories
          .filter((s) => !usedSlugs.has(s.slug))
          .slice(0, limit - result.length);

        for (const sub of remaining) {
          const category = categoryMap.get(sub.category_id);
          result.push({
            slug: sub.slug,
            name: sub.name,
            image_url: sub.image_url,
            icon: category?.icon || "Wrench",
            task_count: 0,
            category_name: category?.name || "",
          });
        }
      }

      return result.slice(0, limit);
    },
    staleTime: 5 * 60 * 1000,
  });
};
