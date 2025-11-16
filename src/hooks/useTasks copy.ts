import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useRealtimeSubscription } from "./useRealtimeSubscription";

export interface Task {
  id: string;
  title: string;
  description: string;
  budget: number;
  location: string | null;
  location_type: string | null;
  category: string | null;
  category_slug: string | null;
  attachments: string[] | null;
  status: string;
  created_at: string;
  updated_at: string;
  client_id: string;
  accepted_bid_id?: string | null;
  bid_count?: number;
  review_deadline?: string | null;
  is_urgent?: boolean | null;
  completion_evidence?: Array<{
    notes?: string;
    fileUrls?: string[];
  }> | null;
  profiles?: {
    first_name: string | null;
    last_name: string | null;
    avatar_url: string | null;
  };
  service_subcategories?: {
    name: string;
  } | null;
  bids?: Array<{
    id: string;
    amount: number;
    message: string | null;
    status: string;
    eta_days: number;
    tasker_id?: string;
  }>;
}

export const useTasks = (filters?: {
  category?: string;
  status?: string;
  search?: string;
}) => {
  // Set up real-time subscription for task updates
  useRealtimeSubscription({
    table: 'tasks',
    queryKeys: [['tasks', filters]],
  });

  return useQuery({
    queryKey: ['tasks', filters],
    staleTime: 30000, // Cache for 30 seconds
    queryFn: async () => {
      let query = supabase
        .from('tasks')
        .select(`
          *,
          profiles:client_id (
            first_name,
            last_name,
            avatar_url
          ),
          bids!bids_task_id_tasks_fkey (
            id,
            amount,
            message,
            status,
            eta_days
          )
        `)
        .order('updated_at', { ascending: false });

      if (filters?.status && filters.status !== 'all') {
        query = query.eq('status', filters.status as any);
      }
      // If status is 'all' or not specified, don't filter by status - show all tasks

      if (filters?.category && filters.category !== 'all') {
        query = query.eq('category_slug', filters.category);
      }

      if (filters?.search) {
        query = query.or(`title.ilike.%${filters.search}%,description.ilike.%${filters.search}%`);
      }

      const { data, error } = await query;

      if (error) throw error;
      
      // Count bids from the bids array (much faster than RPC calls)
      const tasksWithBidCounts = (data || []).map(task => ({
        ...task,
        bid_count: task.bids?.length || 0
      }));
      
      return tasksWithBidCounts as unknown as Task[];
    },
  });
};
