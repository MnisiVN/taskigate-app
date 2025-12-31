import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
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
}

// A "case" is a user with all their KYC documents
export interface KYCCase {
  user_id: string;
  profile: {
    first_name: string | null;
    last_name: string | null;
    avatar_url: string | null;
    location: string | null;
    phone: string | null;
    id_number: string | null;
    created_at: string | null;
  } | null;
  documents: KYCDocument[];
  // Computed fields
  caseStatus: 'pending' | 'approved' | 'rejected' | 'revision_requested';
  latestActivity: string;
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
  revisionCount: number;
}

// Determine overall case status from documents
const computeCaseStatus = (documents: KYCDocument[]): KYCCase['caseStatus'] => {
  // If any document needs attention (pending or revision_requested), that's the priority
  if (documents.some(d => d.status === 'pending')) return 'pending';
  if (documents.some(d => d.status === 'revision_requested')) return 'revision_requested';
  // If all are approved, case is approved
  if (documents.every(d => d.status === 'approved')) return 'approved';
  // Otherwise, some are rejected
  return 'rejected';
};

export const useAdminKYCCases = (statusFilter?: 'pending' | 'approved' | 'rejected' | 'revision_requested' | 'all') => {
  const queryClient = useQueryClient();

  // Subscribe to real-time updates for kyc_documents
  useEffect(() => {
    const channel = supabase
      .channel('admin-kyc-realtime')
      .on(
        'postgres_changes',
        {
          event: '*', // Listen to all events (INSERT, UPDATE, DELETE)
          schema: 'public',
          table: 'kyc_documents',
        },
        () => {
          // Invalidate the query to refetch data
          queryClient.invalidateQueries({ queryKey: ['admin-kyc-cases'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  return useQuery({
    queryKey: ['admin-kyc-cases', statusFilter],
    queryFn: async () => {
      // Fetch all documents
      const { data: allDocs, error } = await supabase
        .from('kyc_documents')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Group documents by user
      const userDocsMap = new Map<string, KYCDocument[]>();
      (allDocs || []).forEach(doc => {
        const existing = userDocsMap.get(doc.user_id) || [];
        existing.push(doc as KYCDocument);
        userDocsMap.set(doc.user_id, existing);
      });

      // Fetch profiles for all users
      const userIds = [...userDocsMap.keys()];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, first_name, last_name, avatar_url, location, phone, id_number, created_at')
        .in('user_id', userIds);

      const profileMap = new Map(
        (profiles || []).map(p => [p.user_id, p])
      );

      // Build cases
      const cases: KYCCase[] = [...userDocsMap.entries()].map(([userId, documents]) => {
        const profile = profileMap.get(userId) || null;
        const caseStatus = computeCaseStatus(documents);
        const latestActivity = documents.reduce((latest, doc) => {
          const docDate = new Date(doc.created_at).getTime();
          return docDate > new Date(latest).getTime() ? doc.created_at : latest;
        }, documents[0].created_at);

        return {
          user_id: userId,
          profile,
          documents,
          caseStatus,
          latestActivity,
          pendingCount: documents.filter(d => d.status === 'pending').length,
          approvedCount: documents.filter(d => d.status === 'approved').length,
          rejectedCount: documents.filter(d => d.status === 'rejected').length,
          revisionCount: documents.filter(d => d.status === 'revision_requested').length,
        };
      });

      // Filter by status if provided
      let filteredCases = cases;
      if (statusFilter && statusFilter !== 'all') {
        filteredCases = cases.filter(c => c.caseStatus === statusFilter);
      }

      // Sort by latest activity (most recent first)
      filteredCases.sort((a, b) => 
        new Date(b.latestActivity).getTime() - new Date(a.latestActivity).getTime()
      );

      return filteredCases;
    },
  });
};

// Fetch all documents for a specific user (kept for backward compat)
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

      // Check if ALL documents for this user are now approved
      const { data: allDocs } = await supabase
        .from('kyc_documents')
        .select('status')
        .eq('user_id', doc.user_id);

      const allApproved = (allDocs || []).every(d => d.status === 'approved');

      // Only set profile to verified if all docs are approved
      if (allApproved) {
        const { error: profileError } = await supabase
          .from('profiles')
          .update({ kyc_status: 'verified' })
          .eq('user_id', doc.user_id);

        if (profileError) throw profileError;
      }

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
      queryClient.invalidateQueries({ queryKey: ['admin-kyc-cases'] });
      queryClient.invalidateQueries({ queryKey: ['user-kyc-documents'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-log'] });
      toast({ title: 'Document approved successfully' });
    },
    onError: (error: any) => {
      toast({ title: 'Failed to approve document', description: error.message, variant: 'destructive' });
    },
  });
};

// Approve ALL pending documents for a user (approve the entire case)
export const useApproveCase = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (userId: string) => {
      // Update all pending documents for this user
      const { error: docError } = await supabase
        .from('kyc_documents')
        .update({
          status: 'approved',
          reviewed_at: new Date().toISOString(),
          reviewed_by: user?.id,
        })
        .eq('user_id', userId)
        .in('status', ['pending', 'revision_requested']);

      if (docError) throw docError;

      // Update profile KYC status
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ kyc_status: 'verified' })
        .eq('user_id', userId);

      if (profileError) throw profileError;

      // Log to audit
      if (user?.id) {
        await supabase.from('admin_audit').insert({
          admin_id: user.id,
          action: 'approve_case',
          entity_type: 'kyc_case',
          entity_id: userId,
          diff_json: { user_id: userId, status: 'approved' },
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-kyc-cases'] });
      queryClient.invalidateQueries({ queryKey: ['user-kyc-documents'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-log'] });
      toast({ title: 'Case approved - All documents verified' });
    },
    onError: (error: any) => {
      toast({ title: 'Failed to approve case', description: error.message, variant: 'destructive' });
    },
  });
};

// Reject ALL pending documents for a user (reject the entire case)
export const useRejectCase = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ userId, reason }: { userId: string; reason: string }) => {
      // Update all pending documents for this user
      const { error: docError } = await supabase
        .from('kyc_documents')
        .update({
          status: 'rejected',
          rejection_reason: reason,
          reviewed_at: new Date().toISOString(),
          reviewed_by: user?.id,
        })
        .eq('user_id', userId)
        .in('status', ['pending', 'revision_requested']);

      if (docError) throw docError;

      // Log to audit
      if (user?.id) {
        await supabase.from('admin_audit').insert({
          admin_id: user.id,
          action: 'reject_case',
          entity_type: 'kyc_case',
          entity_id: userId,
          diff_json: { user_id: userId, status: 'rejected', reason },
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-kyc-cases'] });
      queryClient.invalidateQueries({ queryKey: ['user-kyc-documents'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-log'] });
      toast({ title: 'Case rejected' });
    },
    onError: (error: any) => {
      toast({ title: 'Failed to reject case', description: error.message, variant: 'destructive' });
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
      queryClient.invalidateQueries({ queryKey: ['admin-kyc-cases'] });
      queryClient.invalidateQueries({ queryKey: ['user-kyc-documents'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-log'] });
      toast({ title: 'Document rejected' });
    },
    onError: (error: any) => {
      toast({ title: 'Failed to reject document', description: error.message, variant: 'destructive' });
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
      queryClient.invalidateQueries({ queryKey: ['admin-kyc-cases'] });
      queryClient.invalidateQueries({ queryKey: ['user-kyc-documents'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-log'] });
      toast({ title: 'Revision requested - user will be notified' });
    },
    onError: (error: any) => {
      toast({ title: 'Failed to request revision', description: error.message, variant: 'destructive' });
    },
  });
};

// Keep old hook for backward compatibility but mark as deprecated
/** @deprecated Use useAdminKYCCases instead */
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
      })) as (KYCDocument & { profile?: KYCCase['profile'] })[];
    },
  });
};
