import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface OpenTask {
  id: string;
  title: string;
  budget: number;
  location: string | null;
  created_at: string;
  category: string | null;
}

export const useClientOpenTasks = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['client-open-tasks', user?.id],
    queryFn: async (): Promise<OpenTask[]> => {
      if (!user?.id) return [];

      const { data, error } = await supabase
        .from('tasks')
        .select('id, title, budget, location, created_at, category')
        .eq('client_id', user.id)
        .eq('status', 'open')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    },
    enabled: !!user?.id,
    staleTime: 2 * 60 * 1000,
  });
};
