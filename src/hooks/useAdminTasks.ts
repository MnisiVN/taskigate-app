import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import type { Database } from '@/integrations/supabase/types';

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
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (filters?.status && filters.status !== 'all') {
        query = query.eq('status', filters.status as Database['public']['Enums']['task_status']);
      }

      if (filters?.category && filters.category !== 'all') {
        query = query.eq('category_slug', filters.category);
      }

      if (filters?.search) {
        query = query.or(`title.ilike.%${filters.search}%,description.ilike.%${filters.search}%`);
      }

      const { data, error } = await query;
      if (error) throw error;

      if (!data || data.length === 0) return [];

      // Get unique client IDs and fetch profiles
      const clientIds = [...new Set(data.map(t => t.client_id))];
      const { data: profiles } = await supabase.rpc('get_public_profiles', { 
        profile_user_ids: clientIds 
      });

      type ProfileData = { user_id: string; first_name: string | null; last_name: string | null; avatar_url: string | null };
      const profileMap = new Map<string, ProfileData>(
        (profiles as ProfileData[] || []).map(p => [p.user_id, p])
      );

      // Get bid counts for each task
      const tasksWithDetails = await Promise.all(
        data.map(async (task) => {
          const { count } = await supabase
            .from('bids')
            .select('*', { count: 'exact', head: true })
            .eq('task_id', task.id);

          return {
            ...task,
            client: profileMap.get(task.client_id),
            bid_count: count || 0,
          };
        })
      );

      return tasksWithDetails;
    },
  });
};

// Hook to fetch escalated tasks for admin review
// IMPORTANT: Filters by amendment status (not task status) for accurate pending/resolved counts
export const useAdminEscalations = (statusFilter?: 'pending' | 'resolved' | 'all') => {
  return useQuery({
    queryKey: ['admin-escalations', statusFilter],
    queryFn: async () => {
      const isPending = !statusFilter || statusFilter === 'pending';
      const isResolved = statusFilter === 'resolved';
      
      // Step 1: Fetch amendments first (source of truth for pending/resolved)
      // Pending = escalated status AND no marketplace decision yet
      // Resolved = resolved status AND has marketplace_decided_at
      let amendmentsQuery = supabase
        .from('amendments')
        .select('*')
        .order('escalated_at', { ascending: false });
      
      if (isPending) {
        // Pending: escalated and no decision made yet
        amendmentsQuery = amendmentsQuery
          .eq('status', 'escalated')
          .is('marketplace_decision', null);
      } else if (isResolved) {
        // Resolved: has marketplace decision
        amendmentsQuery = amendmentsQuery
          .eq('status', 'resolved')
          .not('marketplace_decided_at', 'is', null);
      } else {
        // All: both pending and resolved escalation-related amendments
        amendmentsQuery = amendmentsQuery
          .or('and(status.eq.escalated,escalated_at.not.is.null),and(status.eq.resolved,marketplace_decided_at.not.is.null)');
      }

      const { data: amendments, error: amendmentsError } = await amendmentsQuery;
      
      if (amendmentsError) throw amendmentsError;
      if (!amendments || amendments.length === 0) return [];

      // Step 2: Get unique task IDs from amendments
      const taskIds = [...new Set(amendments.map(a => a.task_id))];
      
      // Step 3: Fetch tasks for those IDs
      const { data: tasks, error: tasksError } = await supabase
        .from('tasks')
        .select('*')
        .in('id', taskIds)
        .order('updated_at', { ascending: false });

      if (tasksError) throw tasksError;
      if (!tasks || tasks.length === 0) return [];

      // Get unique IDs for profile lookups
      const clientIds = [...new Set(tasks.map(t => t.client_id))];
      const acceptedBidIds = tasks.filter(t => t.accepted_bid_id).map(t => t.accepted_bid_id);

      // Fetch related data in parallel
      const [profilesResult, bidsResult] = await Promise.all([
        supabase.rpc('get_public_profiles', { profile_user_ids: clientIds }),
        acceptedBidIds.length > 0
          ? supabase.from('bids').select('id, tasker_id').in('id', acceptedBidIds)
          : Promise.resolve({ data: [] }),
      ]);

      type ProfileData = { user_id: string; first_name: string | null; last_name: string | null; avatar_url: string | null };
      const profileMap = new Map<string, ProfileData>(
        (profilesResult.data as ProfileData[] || []).map(p => [p.user_id, p])
      );

      // Get tasker IDs and fetch their profiles
      const taskerIds = [...new Set((bidsResult.data || []).map(b => b.tasker_id))];
      let taskerProfileMap = new Map<string, ProfileData>();
      
      if (taskerIds.length > 0) {
        const { data: taskerProfiles } = await supabase.rpc('get_public_profiles', { 
          profile_user_ids: taskerIds 
        });
        taskerProfileMap = new Map(
          (taskerProfiles as ProfileData[] || []).map(p => [p.user_id, p])
        );
      }

      // Map bids to task for easy lookup
      const bidMap = new Map((bidsResult.data || []).map(b => [b.id, b]));

      // Group amendments by task, keeping only relevant ones per filter
      const amendmentsByTask = amendments.reduce((acc, amendment) => {
        if (!acc[amendment.task_id]) {
          acc[amendment.task_id] = [];
        }
        acc[amendment.task_id].push(amendment);
        return acc;
      }, {} as Record<string, typeof amendments>);

      // Build result with primary amendment (for consistent display)
      return tasks.map(task => {
        const taskAmendments = amendmentsByTask[task.id] || [];
        const bid = task.accepted_bid_id ? bidMap.get(task.accepted_bid_id) : null;
        const taskerId = bid?.tasker_id;
        
        // Primary amendment: prefer pending (escalated), else most recently resolved
        const primaryAmendment = taskAmendments.find(a => a.status === 'escalated' && !a.marketplace_decision)
          || taskAmendments.sort((a, b) => 
              new Date(b.marketplace_decided_at || b.escalated_at || 0).getTime() - 
              new Date(a.marketplace_decided_at || a.escalated_at || 0).getTime()
            )[0]
          || taskAmendments[0];
        
        return {
          ...task,
          client: profileMap.get(task.client_id),
          tasker: taskerId ? taskerProfileMap.get(taskerId) : null,
          amendments: taskAmendments,
          primaryAmendment, // Expose for consistent UI rendering
        };
      });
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
        query = query.eq('status', status as Database['public']['Enums']['dispute_status']);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });
};

export const useResolveDispute = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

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

      // Log to audit
      if (user?.id) {
        await supabase.from('admin_audit').insert({
          admin_id: user.id,
          action: 'resolve',
          entity_type: 'dispute',
          entity_id: disputeId,
          diff_json: { resolution, issueStrike, strikeUserId },
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-disputes'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-log'] });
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
        .select('*')
        .order('created_at', { ascending: false });

      if (status && status !== 'all') {
        query = query.eq('status', status);
      }

      const { data, error } = await query;
      if (error) throw error;
      if (!data || data.length === 0) return [];

      // Get unique requester IDs and task IDs
      const requesterIds = [...new Set(data.map(a => a.requester_id))];
      const taskIds = [...new Set(data.map(a => a.task_id))];
      
      // Fetch profiles and tasks in parallel
      const [profilesResult, tasksResult] = await Promise.all([
        supabase.rpc('get_public_profiles', { profile_user_ids: requesterIds }),
        supabase.from('tasks').select('id, title, client_id, accepted_bid_id').in('id', taskIds),
      ]);

      type ProfileData = { user_id: string; first_name: string | null; last_name: string | null; avatar_url: string | null };
      const profileMap = new Map<string, ProfileData>(
        (profilesResult.data as ProfileData[] || []).map(p => [p.user_id, p])
      );
      const taskMap = new Map(
        (tasksResult.data || []).map(t => [t.id, t])
      );

      return data.map(amendment => ({
        ...amendment,
        requester_profile: profileMap.get(amendment.requester_id),
        task: taskMap.get(amendment.task_id),
      }));
    },
  });
};

export const useResolveAmendment = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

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

      // Log to audit
      if (user?.id) {
        await supabase.from('admin_audit').insert({
          admin_id: user.id,
          action: status === 'approved' ? 'approve' : 'reject',
          entity_type: 'amendment',
          entity_id: amendmentId,
          diff_json: { status, response },
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-amendments'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-log'] });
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
  const { user } = useAuth();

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
      const { data, error } = await supabase
        .from('task_templates')
        .insert(template)
        .select('id')
        .single();

      if (error) throw error;

      // Log to audit
      if (user?.id && data?.id) {
        await supabase.from('admin_audit').insert({
          admin_id: user.id,
          action: 'create',
          entity_type: 'template',
          entity_id: data.id,
          diff_json: { title: template.title },
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-task-templates'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-log'] });
      toast.success('Template created');
    },
    onError: (error) => {
      toast.error('Failed to create template: ' + error.message);
    },
  });
};

export const useUpdateTaskTemplate = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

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

      // Log to audit
      if (user?.id) {
        await supabase.from('admin_audit').insert({
          admin_id: user.id,
          action: 'update',
          entity_type: 'template',
          entity_id: id,
          diff_json: updates,
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-task-templates'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-log'] });
      toast.success('Template updated');
    },
    onError: (error) => {
      toast.error('Failed to update template: ' + error.message);
    },
  });
};

export const useDeleteTaskTemplate = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('task_templates')
        .delete()
        .eq('id', id);

      if (error) throw error;

      // Log to audit
      if (user?.id) {
        await supabase.from('admin_audit').insert({
          admin_id: user.id,
          action: 'delete',
          entity_type: 'template',
          entity_id: id,
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-task-templates'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-log'] });
      toast.success('Template deleted');
    },
    onError: (error) => {
      toast.error('Failed to delete template: ' + error.message);
    },
  });
};

export const useUpdateTaskStatus = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ taskId, status }: { taskId: string; status: string }) => {
      const { error } = await supabase
        .from('tasks')
        .update({ status: status as Database['public']['Enums']['task_status'] })
        .eq('id', taskId);

      if (error) throw error;

      // Log to audit
      if (user?.id) {
        await supabase.from('admin_audit').insert({
          admin_id: user.id,
          action: 'update',
          entity_type: 'task',
          entity_id: taskId,
          diff_json: { status },
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-log'] });
      toast.success('Task status updated');
    },
    onError: (error) => {
      toast.error('Failed to update task: ' + error.message);
    },
  });
};
