import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const useFeaturedServices = (limit: number = 4) => {
  return useQuery({
    queryKey: ["featured-services", limit],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("service_subcategories")
        .select(`
          id,
          name,
          slug,
          description,
          category_id,
          service_categories!inner(name, icon, slug)
        `)
        .eq("is_active", true)
        .limit(limit);

      if (error) throw error;
      
      return data?.map(s => {
        const category = Array.isArray(s.service_categories) 
          ? s.service_categories[0] 
          : s.service_categories;
        return {
          id: s.id,
          name: s.name,
          slug: s.slug,
          description: s.description,
          category_name: category?.name,
          category_icon: category?.icon,
          category_slug: category?.slug,
        };
      }) || [];
    },
    staleTime: 1000 * 60 * 10,
  });
};
