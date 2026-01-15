import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { CACHE_STATIC, CACHE_PROFILE } from "@/lib/cacheConfig";
import { setDbImageCache, setDbSubcategoryImageCache } from "@/lib/categoryImages";

export interface ServiceCategory {
  id: number;
  slug: string;
  name: string;
  icon: string;
  sort_order: number;
  is_active: boolean;
  image_url: string | null;
  updated_at: string;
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
  image_url: string | null;
  updated_at: string;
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
  const query = useQuery({
    queryKey: ['service-categories'],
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

  // Populate the category image cache when data is loaded
  useEffect(() => {
    if (query.data) {
      const cache: Record<string, string> = {};
      query.data.forEach((cat) => {
        if (cat.image_url) {
          const sep = cat.image_url.includes("?") ? "&" : "?";
          cache[cat.slug] = `${cat.image_url}${sep}v=${encodeURIComponent(cat.updated_at)}`;
        }
      });
      setDbImageCache(cache);
    }
  }, [query.data]);

  return query;
};

export const useServiceSubcategories = (categoryId?: number) => {
  const query = useQuery({
    queryKey: ['service-subcategories', categoryId],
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

  // Populate the subcategory image cache when data is loaded
  useEffect(() => {
    if (query.data) {
      const cache: Record<string, string> = {};
      query.data.forEach((sub) => {
        if (sub.image_url) {
          const sep = sub.image_url.includes("?") ? "&" : "?";
          cache[sub.slug] = `${sub.image_url}${sep}v=${encodeURIComponent(sub.updated_at)}`;
        }
      });
      setDbSubcategoryImageCache(cache);
    }
  }, [query.data]);

  return query;
};

export const useServicePriceHint = (subcategorySlug?: string) => {
  return useQuery({
    queryKey: ['service-price-hint', subcategorySlug],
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
    queryKey: ['search-services', searchTerm],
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
