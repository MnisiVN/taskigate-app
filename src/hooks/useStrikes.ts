import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { queryKeys } from "@/lib/queryKeys";

export interface Strike {
  id: string;
  user_id: string;
  task_id: string | null;
  dispute_id: string | null;
  reason: string;
  severity: string;
  issued_by: string | null;
  issued_at: string;
  expires_at: string | null;
  revoked_at: string | null;
  revoked_by: string | null;
  revoke_reason: string | null;
  notes: string | null;
  created_at: string;
  task?: {
    title: string;
  } | null;
}

export const useStrikes = (userId?: string) => {
  return useQuery({
    queryKey: queryKeys.strikes.byUser(userId || ''),
    queryFn: async () => {
      if (!userId) return [];

      const { data, error } = await supabase
        .from("strikes")
        .select(`
          *,
          task:tasks(title)
        `)
        .eq("user_id", userId)
        .order("issued_at", { ascending: false });

      if (error) throw error;
      return data as Strike[];
    },
    enabled: !!userId,
  });
};

export const useActiveStrikeCount = (userId?: string) => {
  return useQuery({
    queryKey: queryKeys.strikes.count(userId || ''),
    queryFn: async () => {
      if (!userId) return 0;

      const { data, error } = await supabase.rpc("get_active_strike_count", {
        p_user_id: userId,
      });

      if (error) throw error;
      return data as number;
    },
    enabled: !!userId,
  });
};
