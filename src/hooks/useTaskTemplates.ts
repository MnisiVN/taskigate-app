import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface TaskTemplate {
  id: string;
  slug: string;
  title: string;
  icon_name: string;
  subcategory_slug: string;
  description: string;
  min_budget: number;
  max_budget: number;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
  subcategory?: {
    name: string;
    category_id: number;
    category: {
      name: string;
    };
  };
}

export const useTaskTemplates = () => {
  return useQuery({
    queryKey: ['task-templates'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('task_templates')
        .select(`
          *,
          subcategory:service_subcategories!task_templates_subcategory_slug_fkey(
            name,
            category_id,
            category:service_categories!service_subcategories_category_id_fkey(
              name
            )
          )
        `)
        .eq('is_active', true)
        .order('sort_order', { ascending: true });

      if (error) throw error;
      return data as TaskTemplate[];
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};
