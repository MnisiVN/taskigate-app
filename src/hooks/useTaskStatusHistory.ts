import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface TaskStatusHistoryEntry {
  id: string;
  task_id: string;
  status: string;
  changed_at: string;
  changed_by: string | null;
}

export function useTaskStatusHistory(taskId: string | undefined) {
  return useQuery({
    queryKey: ["task-status-history", taskId],
    queryFn: async () => {
      if (!taskId) return [];
      
      const { data, error } = await supabase
        .from("task_status_history")
        .select("*")
        .eq("task_id", taskId)
        .order("changed_at", { ascending: true });
      
      if (error) throw error;
      return data as TaskStatusHistoryEntry[];
    },
    enabled: !!taskId,
    staleTime: 30000,
  });
}
