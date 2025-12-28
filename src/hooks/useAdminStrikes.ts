import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export interface Strike {
  id: string;
  user_id: string;
  task_id: string | null;
  dispute_id: string | null;
  reason: string;
  severity: 'minor' | 'major' | 'critical';
  notes: string | null;
  issued_at: string;
  issued_by: string | null;
  expires_at: string | null;
  revoked_at: string | null;
  revoked_by: string | null;
  revoke_reason: string | null;
  // Joined data
  profile?: {
    first_name: string | null;
    last_name: string | null;
    avatar_url: string | null;
  };
}

export const useAdminStrikes = (includeRevoked = false) => {
  return useQuery({
    queryKey: ['admin-strikes', includeRevoked],
    queryFn: async () => {
      let query = supabase
        .from('strikes')
        .select('*')
        .order('issued_at', { ascending: false });

      if (!includeRevoked) {
        query = query.is('revoked_at', null);
      }

      const { data, error } = await query;
      if (error) throw error;

      // Fetch profile data
      const userIds = [...new Set((data || []).map(s => s.user_id))];
      const { data: profiles } = await supabase
        .rpc('get_public_profiles', { profile_user_ids: userIds });

      const profileMap = new Map(
        (profiles || []).map(p => [p.user_id, p])
      );

      return (data || []).map(strike => ({
        ...strike,
        profile: profileMap.get(strike.user_id),
      })) as Strike[];
    },
  });
};

export const useUserStrikes = (userId: string) => {
  return useQuery({
    queryKey: ['admin-user-strikes', userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('strikes')
        .select('*')
        .eq('user_id', userId)
        .order('issued_at', { ascending: false });

      if (error) throw error;
      return data as Strike[];
    },
    enabled: !!userId,
  });
};

export const useIssueStrike = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({
      userId,
      reason,
      severity,
      notes,
      taskId,
      expiresInDays,
    }: {
      userId: string;
      reason: string;
      severity: 'minor' | 'major' | 'critical';
      notes?: string;
      taskId?: string;
      expiresInDays?: number;
    }) => {
      const expiresAt = expiresInDays
        ? new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000).toISOString()
        : null;

      const { data: strike, error } = await supabase.from('strikes').insert({
        user_id: userId,
        reason,
        severity,
        notes,
        task_id: taskId,
        expires_at: expiresAt,
        issued_by: user?.id,
      }).select('id').single();

      if (error) throw error;

      // Log to audit
      if (user?.id && strike?.id) {
        await supabase.from('admin_audit').insert({
          admin_id: user.id,
          action: 'create',
          entity_type: 'strike',
          entity_id: strike.id,
          diff_json: { user_id: userId, severity, reason },
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-strikes'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-log'] });
      toast({ title: 'Strike issued successfully' });
    },
    onError: (error: any) => {
      toast({ title: 'Failed to issue strike', description: error.message, variant: 'destructive' });
    },
  });
};

export const useRevokeStrike = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ strikeId, reason }: { strikeId: string; reason: string }) => {
      const { error } = await supabase
        .from('strikes')
        .update({
          revoked_at: new Date().toISOString(),
          revoke_reason: reason,
          revoked_by: user?.id,
        })
        .eq('id', strikeId);

      if (error) throw error;

      // Log to audit
      if (user?.id) {
        await supabase.from('admin_audit').insert({
          admin_id: user.id,
          action: 'revoke',
          entity_type: 'strike',
          entity_id: strikeId,
          diff_json: { revoke_reason: reason },
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-strikes'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-log'] });
      toast({ title: 'Strike revoked successfully' });
    },
    onError: (error: any) => {
      toast({ title: 'Failed to revoke strike', description: error.message, variant: 'destructive' });
    },
  });
};
