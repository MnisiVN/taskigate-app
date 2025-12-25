import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { CACHE_STATIC_LONG } from "@/lib/cacheConfig";

export const usePlatformSettings = () => {
  return useQuery({
    queryKey: ['platform-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('key, value_json')
        .eq('key', 'platform_fee_percent')
        .single();

      if (error) throw error;

      return {
        platformFeePercent: data?.value_json as number || 8,
      };
    },
    ...CACHE_STATIC_LONG,
  });
};
