import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export interface AdminUser {
  id: string;
  user_id: string;
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
  location: string | null;
  avatar_url: string | null;
  bio: string | null;
  role: 'client' | 'tasker' | 'admin';
  rating: number | null;
  total_reviews: number | null;
  kyc_status: 'unverified' | 'pending' | 'verified' | null;
  created_at: string;
  suspended_until: string | null;
}

export interface AdminUserFilters {
  role?: 'client' | 'tasker' | 'admin' | 'all';
  kycStatus?: 'unverified' | 'pending' | 'verified' | 'all';
  suspended?: boolean | 'all';
  search?: string;
}

export const useAdminUsers = (filters?: AdminUserFilters) => {
  return useQuery({
    queryKey: ['admin-users', filters],
    queryFn: async () => {
      let query = supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (filters?.role && filters.role !== 'all') {
        query = query.eq('role', filters.role);
      }

      if (filters?.kycStatus && filters.kycStatus !== 'all') {
        query = query.eq('kyc_status', filters.kycStatus);
      }

      if (filters?.suspended === true) {
        query = query.not('suspended_until', 'is', null);
      } else if (filters?.suspended === false) {
        query = query.is('suspended_until', null);
      }

      const { data, error } = await query;

      if (error) throw error;

      // Client-side search filter
      let results = data as AdminUser[];
      if (filters?.search) {
        const searchLower = filters.search.toLowerCase();
        results = results.filter(user =>
          user.first_name?.toLowerCase().includes(searchLower) ||
          user.last_name?.toLowerCase().includes(searchLower) ||
          user.location?.toLowerCase().includes(searchLower)
        );
      }

      return results;
    },
  });
};

export const useAdminUser = (userId: string) => {
  return useQuery({
    queryKey: ['admin-user', userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error) throw error;
      return data as AdminUser;
    },
    enabled: !!userId,
  });
};

export const useSuspendUser = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ userId, days }: { userId: string; days: number }) => {
      const suspendUntil = new Date();
      suspendUntil.setDate(suspendUntil.getDate() + days);

      const { error } = await supabase
        .from('profiles')
        .update({ suspended_until: suspendUntil.toISOString() })
        .eq('user_id', userId);

      if (error) throw error;

      // Log to audit
      if (user?.id) {
        await supabase.from('admin_audit').insert({
          admin_id: user.id,
          action: 'suspend',
          entity_type: 'user',
          entity_id: userId,
          diff_json: { days, suspended_until: suspendUntil.toISOString() },
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-log'] });
      toast({ title: 'User suspended successfully' });
    },
    onError: (error: any) => {
      toast({ title: 'Failed to suspend user', description: error.message, variant: 'destructive' });
    },
  });
};

export const useUnsuspendUser = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase
        .from('profiles')
        .update({ suspended_until: null })
        .eq('user_id', userId);

      if (error) throw error;

      // Log to audit
      if (user?.id) {
        await supabase.from('admin_audit').insert({
          admin_id: user.id,
          action: 'unsuspend',
          entity_type: 'user',
          entity_id: userId,
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-log'] });
      toast({ title: 'User unsuspended successfully' });
    },
    onError: (error: any) => {
      toast({ title: 'Failed to unsuspend user', description: error.message, variant: 'destructive' });
    },
  });
};

export const useUpdateUserRole = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: 'client' | 'tasker' | 'admin' }) => {
      // Update profile role
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ role })
        .eq('user_id', userId);

      if (profileError) throw profileError;

      // Update user_roles table
      const { error: roleError } = await supabase
        .from('user_roles')
        .upsert({ user_id: userId, role }, { onConflict: 'user_id,role' });

      if (roleError) throw roleError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast({ title: 'User role updated successfully' });
    },
    onError: (error: any) => {
      toast({ title: 'Failed to update role', description: error.message, variant: 'destructive' });
    },
  });
};
