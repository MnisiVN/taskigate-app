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
  service_subcategories?: {
    name: string;
    category_id: number;
    service_categories?: {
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
          service_subcategories!inner(
            name,
            category_id,
            service_categories!inner(
              name
            )
          )
        `)
        .eq('is_active', true)
        .order('sort_order', { ascending: true });

      if (error) {
        console.error('Error fetching templates:', error);
        throw error;
      }
      
      return data as TaskTemplate[];
    },
    staleTime: 30 * 60 * 1000, // 30 minutes - templates rarely change
    gcTime: 60 * 60 * 1000, // 1 hour
  });
};
