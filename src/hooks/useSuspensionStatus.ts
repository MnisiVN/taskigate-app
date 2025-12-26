import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { queryKeys } from "@/lib/queryKeys";

export interface SuspensionStatus {
  isSuspended: boolean;
  suspendedUntil: Date | null;
  daysRemaining: number | null;
}

export const useSuspensionStatus = (userId?: string) => {
  return useQuery({
    queryKey: queryKeys.profiles.suspension(userId || ''),
    queryFn: async (): Promise<SuspensionStatus> => {
      if (!userId) {
        return { isSuspended: false, suspendedUntil: null, daysRemaining: null };
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("suspended_until")
        .eq("user_id", userId)
        .single();

      if (error) throw error;

      const suspendedUntil = data?.suspended_until 
        ? new Date(data.suspended_until) 
        : null;
      
      const now = new Date();
      const isSuspended = suspendedUntil ? suspendedUntil > now : false;
      
      let daysRemaining: number | null = null;
      if (isSuspended && suspendedUntil) {
        daysRemaining = Math.ceil(
          (suspendedUntil.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
        );
      }

      return {
        isSuspended,
        suspendedUntil,
        daysRemaining,
      };
    },
    enabled: !!userId,
  });
};
