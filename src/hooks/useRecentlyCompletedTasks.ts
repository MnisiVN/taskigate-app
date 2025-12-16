import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface CompletedTask {
  id: string;
  title: string;
  category_slug: string | null;
  location: string | null;
  budget: number;
  completed_at: string;
  client: {
    first_name: string | null;
    avatar_url: string | null;
  };
}

// What Others Are Getting Done - recently completed tasks in the area
export const useWhatOthersCompleted = (limit: number = 5) => {
  return useQuery({
    queryKey: ["what-others-completed", limit],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tasks")
        .select(`
          id,
          title,
          category_slug,
          location,
          budget,
          updated_at,
          profiles!tasks_client_id_profiles_fkey (
            first_name,
            avatar_url
          )
        `)
        .eq("status", "completed")
        .order("updated_at", { ascending: false })
        .limit(limit);

      if (error) throw error;

      return (data || []).map((task: any) => ({
        id: task.id,
        title: task.title,
        category_slug: task.category_slug,
        location: task.location,
        budget: task.budget,
        completed_at: task.updated_at,
        client: {
          first_name: task.profiles?.first_name || "Someone",
          avatar_url: task.profiles?.avatar_url,
        },
      })) as CompletedTask[];
    },
    staleTime: 2 * 60 * 1000,
  });
};

// User's own recently completed tasks
export const useMyCompletedTasks = (userId: string | undefined, limit: number = 5) => {
  return useQuery({
    queryKey: ["my-completed-tasks", userId, limit],
    queryFn: async () => {
      if (!userId) return [];

      const { data, error } = await supabase
        .from("tasks")
        .select(`
          id,
          title,
          description,
          category_slug,
          location,
          budget,
          updated_at,
          bids!fk_tasks_accepted_bid (
            tasker_id,
            amount,
            profiles!bids_tasker_id_profiles_fkey (
              first_name,
              last_name,
              avatar_url
            )
          )
        `)
        .eq("client_id", userId)
        .eq("status", "completed")
        .order("updated_at", { ascending: false })
        .limit(limit);

      if (error) throw error;

      return (data || []).map((task: any) => ({
        id: task.id,
        title: task.title,
        description: task.description,
        category_slug: task.category_slug,
        location: task.location,
        budget: task.budget,
        accepted_bid_amount: task.bids?.amount ?? null,
        completed_at: task.updated_at,
        tasker: task.bids ? {
          id: task.bids.tasker_id,
          first_name: task.bids.profiles?.first_name,
          last_name: task.bids.profiles?.last_name,
          avatar_url: task.bids.profiles?.avatar_url,
        } : null,
      }));
    },
    enabled: !!userId,
    staleTime: 2 * 60 * 1000,
  });
};
