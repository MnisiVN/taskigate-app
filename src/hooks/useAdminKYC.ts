import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export interface KYCDocument {
  id: string;
  user_id: string;
  document_type: string;
  file_name: string;
  file_path: string;
  status: 'pending' | 'approved' | 'rejected';
  rejection_reason: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  // Joined profile data
  profile?: {
    first_name: string | null;
    last_name: string | null;
    avatar_url: string | null;
  };
}

export const useAdminKYC = (status?: 'pending' | 'approved' | 'rejected' | 'all') => {
  return useQuery({
    queryKey: ['admin-kyc', status],
    queryFn: async () => {
      let query = supabase
        .from('kyc_documents')
        .select('*')
        .order('created_at', { ascending: false });

      if (status && status !== 'all') {
        query = query.eq('status', status);
      }

      const { data, error } = await query;
      if (error) throw error;

      // Fetch profile data for each document
      const userIds = [...new Set((data || []).map(d => d.user_id))];
      const { data: profiles } = await supabase
        .rpc('get_public_profiles', { profile_user_ids: userIds });

      const profileMap = new Map(
        (profiles || []).map(p => [p.user_id, p])
      );

      return (data || []).map(doc => ({
        ...doc,
        profile: profileMap.get(doc.user_id),
      })) as KYCDocument[];
    },
  });
};

export const useApproveKYC = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (documentId: string) => {
      // Get the document to find user_id
      const { data: doc, error: fetchError } = await supabase
        .from('kyc_documents')
        .select('user_id')
        .eq('id', documentId)
        .single();

      if (fetchError) throw fetchError;

      // Update document status
      const { error: docError } = await supabase
        .from('kyc_documents')
        .update({
          status: 'approved',
          reviewed_at: new Date().toISOString(),
          reviewed_by: user?.id,
        })
        .eq('id', documentId);

      if (docError) throw docError;

      // Update profile KYC status
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ kyc_status: 'verified' })
        .eq('user_id', doc.user_id);

      if (profileError) throw profileError;

      // Log to audit
      if (user?.id) {
        await supabase.from('admin_audit').insert({
          admin_id: user.id,
          action: 'approve',
          entity_type: 'kyc',
          entity_id: documentId,
          diff_json: { user_id: doc.user_id, status: 'approved' },
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-kyc'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-log'] });
      toast({ title: 'KYC approved successfully' });
    },
    onError: (error: any) => {
      toast({ title: 'Failed to approve KYC', description: error.message, variant: 'destructive' });
    },
  });
};

export const useRejectKYC = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ documentId, reason }: { documentId: string; reason: string }) => {
      // Get the document to find user_id
      const { data: doc, error: fetchError } = await supabase
        .from('kyc_documents')
        .select('user_id')
        .eq('id', documentId)
        .single();

      if (fetchError) throw fetchError;

      const { error } = await supabase
        .from('kyc_documents')
        .update({
          status: 'rejected',
          rejection_reason: reason,
          reviewed_at: new Date().toISOString(),
          reviewed_by: user?.id,
        })
        .eq('id', documentId);

      if (error) throw error;

      // Log to audit
      if (user?.id) {
        await supabase.from('admin_audit').insert({
          admin_id: user.id,
          action: 'reject',
          entity_type: 'kyc',
          entity_id: documentId,
          diff_json: { user_id: doc.user_id, status: 'rejected', reason },
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-kyc'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-log'] });
      toast({ title: 'KYC rejected' });
    },
    onError: (error: any) => {
      toast({ title: 'Failed to reject KYC', description: error.message, variant: 'destructive' });
    },
  });
};
