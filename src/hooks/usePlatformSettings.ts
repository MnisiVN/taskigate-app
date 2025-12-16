import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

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
    staleTime: 60 * 60 * 1000, // 1 hour - settings rarely change
    gcTime: 2 * 60 * 60 * 1000, // 2 hours
  });
};
