import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export const useAdminTasks = (filters?: {
  status?: string;
  category?: string;
  search?: string;
}) => {
  return useQuery({
    queryKey: ['admin-tasks', filters],
    queryFn: async () => {
      let query = supabase
        .from('tasks')
        .select(`
          *,
          client:profiles!tasks_client_id_profiles_fkey(user_id, first_name, last_name, avatar_url),
          bids(count)
        `)
        .order('created_at', { ascending: false })
        .limit(100);

      if (filters?.status && filters.status !== 'all') {
        query = query.eq('status', filters.status);
      }

      if (filters?.category && filters.category !== 'all') {
        query = query.eq('category_slug', filters.category);
      }

      if (filters?.search) {
        query = query.or(`title.ilike.%${filters.search}%,description.ilike.%${filters.search}%`);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });
};

export const useAdminDisputes = (status?: string) => {
  return useQuery({
    queryKey: ['admin-disputes', status],
    queryFn: async () => {
      let query = supabase
        .from('disputes')
        .select('*')
        .order('created_at', { ascending: false });

      if (status && status !== 'all') {
        query = query.eq('status', status);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });
};

export const useResolveDispute = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      disputeId, 
      resolution, 
      issueStrike,
      strikeUserId,
      strikeReason
    }: { 
      disputeId: string; 
      resolution: string;
      issueStrike?: boolean;
      strikeUserId?: string;
      strikeReason?: string;
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { error } = await supabase
        .from('disputes')
        .update({
          status: 'resolved',
          resolution,
          resolved_at: new Date().toISOString(),
          resolved_by: user?.id,
        })
        .eq('id', disputeId);

      if (error) throw error;

      // Issue strike if requested
      if (issueStrike && strikeUserId && strikeReason) {
        const { error: strikeError } = await supabase
          .from('strikes')
          .insert({
            user_id: strikeUserId,
            reason: strikeReason,
            dispute_id: disputeId,
            issued_by: user?.id,
            severity: 'major',
          });

        if (strikeError) throw strikeError;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-disputes'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      toast.success('Dispute resolved successfully');
    },
    onError: (error) => {
      toast.error('Failed to resolve dispute: ' + error.message);
    },
  });
};

export const useAdminAmendments = (status?: string) => {
  return useQuery({
    queryKey: ['admin-amendments', status],
    queryFn: async () => {
      let query = supabase
        .from('amendments')
        .select(`
          *,
          task:tasks(id, title, client_id, accepted_bid_id)
        `)
        .order('created_at', { ascending: false });

      if (status && status !== 'all') {
        query = query.eq('status', status);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });
};

export const useResolveAmendment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      amendmentId, 
      status,
      response
    }: { 
      amendmentId: string; 
      status: 'approved' | 'rejected';
      response?: string;
    }) => {
      const { error } = await supabase
        .from('amendments')
        .update({
          status,
          tasker_response: response,
          responded_at: new Date().toISOString(),
        })
        .eq('id', amendmentId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-amendments'] });
      toast.success('Amendment resolved');
    },
    onError: (error) => {
      toast.error('Failed to resolve amendment: ' + error.message);
    },
  });
};

export const useAdminTaskTemplates = () => {
  return useQuery({
    queryKey: ['admin-task-templates'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('task_templates')
        .select('*')
        .order('sort_order', { ascending: true });

      if (error) throw error;
      return data;
    },
  });
};

export const useCreateTaskTemplate = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (template: {
      title: string;
      description: string;
      slug: string;
      subcategory_slug: string;
      icon_name: string;
      min_budget: number;
      max_budget: number;
      is_active?: boolean;
      sort_order?: number;
    }) => {
      const { error } = await supabase
        .from('task_templates')
        .insert(template);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-task-templates'] });
      toast.success('Template created');
    },
    onError: (error) => {
      toast.error('Failed to create template: ' + error.message);
    },
  });
};

export const useUpdateTaskTemplate = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, updates }: { 
      id: string; 
      updates: Partial<{
        title: string;
        description: string;
        slug: string;
        subcategory_slug: string;
        icon_name: string;
        min_budget: number;
        max_budget: number;
        is_active: boolean;
        sort_order: number;
      }>;
    }) => {
      const { error } = await supabase
        .from('task_templates')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-task-templates'] });
      toast.success('Template updated');
    },
    onError: (error) => {
      toast.error('Failed to update template: ' + error.message);
    },
  });
};

export const useDeleteTaskTemplate = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('task_templates')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-task-templates'] });
      toast.success('Template deleted');
    },
    onError: (error) => {
      toast.error('Failed to delete template: ' + error.message);
    },
  });
};

export const useUpdateTaskStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ taskId, status }: { taskId: string; status: string }) => {
      const { error } = await supabase
        .from('tasks')
        .update({ status })
        .eq('id', taskId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-tasks'] });
      toast.success('Task status updated');
    },
    onError: (error) => {
      toast.error('Failed to update task: ' + error.message);
    },
  });
};
