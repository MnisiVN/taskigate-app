import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const useInvitedTasks = (userId: string | undefined) => {
  return useQuery({
    queryKey: ["invited-tasks", userId],
    queryFn: async () => {
      if (!userId) return [];

      const { data, error } = await supabase
        .from("tasks")
        .select(`
          id,
          title,
          description,
          budget,
          location,
          category_slug,
          is_urgent,
          created_at,
          status,
          profiles:client_id (
            first_name,
            last_name,
            avatar_url
          )
        `)
        .eq("preferred_tasker_id", userId)
        .eq("status", "open")
        .order("created_at", { ascending: false })
        .limit(5);

      if (error) throw error;
      return data || [];
    },
    enabled: !!userId,
    staleTime: 1000 * 60 * 2,
  });
};
