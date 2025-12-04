import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const usePriceEstimates = (limit: number = 5) => {
  return useQuery({
    queryKey: ["price-estimates", limit],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tasks")
        .select(`
          id,
          title,
          budget,
          category_slug,
          service_subcategories!tasks_category_slug_fkey(
            name,
            service_categories(name, icon)
          )
        `)
        .eq("status", "completed")
        .order("updated_at", { ascending: false })
        .limit(limit);

      if (error) throw error;

      return data?.map(t => {
        const subcategory = Array.isArray(t.service_subcategories) 
          ? t.service_subcategories[0] 
          : t.service_subcategories;
        const category = subcategory?.service_categories 
          ? (Array.isArray(subcategory.service_categories) 
              ? subcategory.service_categories[0] 
              : subcategory.service_categories)
          : null;
        return {
          id: t.id,
          title: t.title,
          price: t.budget,
          category_slug: t.category_slug,
          subcategory_name: subcategory?.name,
          category_name: category?.name,
          category_icon: category?.icon,
        };
      }) || [];
    },
    staleTime: 1000 * 60 * 5,
  });
};
