import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { queryKeys } from "@/lib/queryKeys";
import { CACHE_PROFILE } from "@/lib/cacheConfig";

export const useKYCStatus = (userId?: string) => {
  const { data: status = "unverified", isLoading: loading, refetch } = useQuery({
    queryKey: queryKeys.profiles.kyc(userId || ''),
    queryFn: async () => {
      if (!userId) return "unverified";

      const { data: profile, error } = await supabase
        .from("profiles")
        .select("kyc_status")
        .eq("user_id", userId)
        .single();

      if (error) {
        console.error("Error fetching KYC status:", error);
        return "unverified";
      }

      return profile?.kyc_status || "unverified";
    },
    enabled: !!userId,
    ...CACHE_PROFILE,
  });

  return {
    status,
    loading,
    refetch,
  };
};
