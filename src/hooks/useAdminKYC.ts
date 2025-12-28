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
  status: 'pending' | 'approved' | 'rejected' | 'revision_requested';
  rejection_reason: string | null;
  revision_notes: string | null;
  revision_requested_at: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  // Joined profile data
  profile?: {
    first_name: string | null;
    last_name: string | null;
    avatar_url: string | null;
    location: string | null;
    phone: string | null;
    id_number: string | null;
    created_at: string | null;
  };
}

export const useAdminKYC = (status?: 'pending' | 'approved' | 'rejected' | 'revision_requested' | 'all') => {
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
        .from('profiles')
        .select('user_id, first_name, last_name, avatar_url, location, phone, id_number, created_at')
        .in('user_id', userIds);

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

// Fetch all documents for a specific user
export const useUserKYCDocuments = (userId: string | null) => {
  return useQuery({
    queryKey: ['user-kyc-documents', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('kyc_documents')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as KYCDocument[];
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

export const useRequestRevision = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ documentId, notes }: { documentId: string; notes: string }) => {
      const { data: doc, error: fetchError } = await supabase
        .from('kyc_documents')
        .select('user_id')
        .eq('id', documentId)
        .single();

      if (fetchError) throw fetchError;

      const { error } = await supabase
        .from('kyc_documents')
        .update({
          status: 'revision_requested',
          revision_notes: notes,
          revision_requested_at: new Date().toISOString(),
          reviewed_by: user?.id,
        })
        .eq('id', documentId);

      if (error) throw error;

      // Update profile KYC status back to pending
      await supabase
        .from('profiles')
        .update({ kyc_status: 'pending' })
        .eq('user_id', doc.user_id);

      // Log to audit
      if (user?.id) {
        await supabase.from('admin_audit').insert({
          admin_id: user.id,
          action: 'revision_requested',
          entity_type: 'kyc',
          entity_id: documentId,
          diff_json: { user_id: doc.user_id, status: 'revision_requested', notes },
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-kyc'] });
      queryClient.invalidateQueries({ queryKey: ['user-kyc-documents'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-log'] });
      toast({ title: 'Revision requested - user will be notified' });
    },
    onError: (error: any) => {
      toast({ title: 'Failed to request revision', description: error.message, variant: 'destructive' });
    },
  });
};
