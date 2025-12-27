import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export const useAdminCategories = () => {
  return useQuery({
    queryKey: ['admin-categories'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('service_categories')
        .select('*')
        .order('sort_order', { ascending: true });

      if (error) throw error;
      return data;
    },
  });
};

export const useUpdateCategory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      id, 
      updates 
    }: { 
      id: number; 
      updates: Partial<{
        name: string;
        slug: string;
        icon: string;
        image_url: string;
        is_active: boolean;
        sort_order: number;
      }>;
    }) => {
      const { error } = await supabase
        .from('service_categories')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      queryClient.invalidateQueries({ queryKey: ['service-categories'] });
      toast.success('Category updated');
    },
    onError: (error) => {
      toast.error('Failed to update category: ' + error.message);
    },
  });
};

export const useAdminSubcategories = (categoryId?: number) => {
  return useQuery({
    queryKey: ['admin-subcategories', categoryId],
    queryFn: async () => {
      let query = supabase
        .from('service_subcategories')
        .select(`
          *,
          category:service_categories(id, name, slug)
        `)
        .order('name', { ascending: true });

      if (categoryId) {
        query = query.eq('category_id', categoryId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });
};

export const useUpdateSubcategory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      id, 
      updates 
    }: { 
      id: number; 
      updates: Partial<{
        name: string;
        slug: string;
        description: string;
        category_id: number;
        is_active: boolean;
        regulated: boolean;
        scoping_questions: string[];
        search_tags: string[];
      }>;
    }) => {
      const { error } = await supabase
        .from('service_subcategories')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-subcategories'] });
      toast.success('Subcategory updated');
    },
    onError: (error) => {
      toast.error('Failed to update subcategory: ' + error.message);
    },
  });
};

export const useAdminPriceHints = () => {
  return useQuery({
    queryKey: ['admin-price-hints'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('service_price_hints')
        .select(`
          *,
          subcategory:service_subcategories(id, name, slug)
        `)
        .order('subcategory_slug', { ascending: true });

      if (error) throw error;
      return data;
    },
  });
};

export const useUpdatePriceHint = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      id, 
      updates 
    }: { 
      id: string; 
      updates: Partial<{
        basis: string;
        hourly_min: number;
        hourly_max: number;
        fixed_min: number;
        fixed_max: number;
        callout_min: number;
        callout_max: number;
        per_unit_min: number;
        per_unit_max: number;
        unit_type: string;
        notes: string;
        labour_only: boolean;
      }>;
    }) => {
      const { error } = await supabase
        .from('service_price_hints')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-price-hints'] });
      toast.success('Price hint updated');
    },
    onError: (error) => {
      toast.error('Failed to update price hint: ' + error.message);
    },
  });
};

export const useCreatePriceHint = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (priceHint: {
      subcategory_slug: string;
      basis: string;
      hourly_min?: number;
      hourly_max?: number;
      fixed_min?: number;
      fixed_max?: number;
      callout_min?: number;
      callout_max?: number;
      per_unit_min?: number;
      per_unit_max?: number;
      unit_type?: string;
      notes?: string;
      labour_only?: boolean;
    }) => {
      const { error } = await supabase
        .from('service_price_hints')
        .insert(priceHint);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-price-hints'] });
      toast.success('Price hint created');
    },
    onError: (error) => {
      toast.error('Failed to create price hint: ' + error.message);
    },
  });
};
