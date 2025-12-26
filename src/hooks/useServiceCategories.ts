import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { CACHE_STATIC, CACHE_PROFILE } from "@/lib/cacheConfig";
import { queryKeys } from "@/lib/queryKeys";

export interface ServiceCategory {
  id: number;
  slug: string;
  name: string;
  icon: string;
  sort_order: number;
  is_active: boolean;
}

export interface ServiceSubcategory {
  id: number;
  category_id: number;
  slug: string;
  name: string;
  description: string | null;
  regulated: boolean;
  ruleset_ref: string | null;
  search_tags: string[];
  scoping_questions: string[];
  is_active: boolean;
}

export interface ServicePriceHint {
  id: string;
  subcategory_slug: string;
  currency: string;
  basis: string;
  hourly_min: number | null;
  hourly_max: number | null;
  fixed_min: number | null;
  fixed_max: number | null;
  callout_min: number | null;
  callout_max: number | null;
  per_unit_min: number | null;
  per_unit_max: number | null;
  unit_type: string | null;
  labour_only: boolean;
  notes: string | null;
}

export const useServiceCategories = () => {
  return useQuery({
    queryKey: queryKeys.services.categories(),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('service_categories')
        .select('*')
        .eq('is_active', true)
        .order('sort_order');

      if (error) throw error;
      return data as ServiceCategory[];
    },
    ...CACHE_STATIC,
  });
};

export const useServiceSubcategories = (categoryId?: number) => {
  return useQuery({
    queryKey: queryKeys.services.subcategories(categoryId),
    queryFn: async () => {
      let query = supabase
        .from('service_subcategories')
        .select('*')
        .eq('is_active', true);

      if (categoryId) {
        query = query.eq('category_id', categoryId);
      }

      const { data, error } = await query.order('name');

      if (error) throw error;
      return data as ServiceSubcategory[];
    },
    ...CACHE_STATIC,
  });
};

export const useServicePriceHint = (subcategorySlug?: string) => {
  return useQuery({
    queryKey: queryKeys.services.priceHint(subcategorySlug || ''),
    queryFn: async () => {
      if (!subcategorySlug) return null;

      const { data, error } = await supabase
        .from('service_price_hints')
        .select('*')
        .eq('subcategory_slug', subcategorySlug)
        .maybeSingle();

      if (error) throw error;
      return data as ServicePriceHint | null;
    },
    enabled: !!subcategorySlug,
    ...CACHE_STATIC,
  });
};

export const useSearchServices = (searchTerm: string) => {
  return useQuery({
    queryKey: queryKeys.services.search(searchTerm),
    queryFn: async () => {
      if (!searchTerm || searchTerm.length < 2) return [];

      const { data, error } = await supabase
        .from('service_subcategories')
        .select(`
          *,
          service_categories (
            name,
            icon
          )
        `)
        .eq('is_active', true)
        .or(`name.ilike.%${searchTerm}%,search_tags.cs.{${searchTerm}}`);

      if (error) throw error;
      return data;
    },
    enabled: searchTerm.length >= 2,
    ...CACHE_PROFILE,
  });
};
