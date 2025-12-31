import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface KYCDocument {
  id: string;
  document_type: string;
  file_path: string;
  file_name: string;
  status: 'pending' | 'approved' | 'rejected' | 'revision_requested';
  rejection_reason?: string;
  revision_notes?: string;
  created_at: string;
  reviewed_at?: string;
}

export interface KYCSubmission {
  documents: KYCDocument[];
  overallStatus: 'none' | 'pending' | 'approved' | 'rejected' | 'revision_requested' | 'partial';
  hasAllDocuments: boolean;
  missingDocuments: string[];
  documentsNeedingRevision: KYCDocument[];
}

const REQUIRED_DOCUMENTS = ['id_front', 'id_back', 'selfie', 'proof_of_address'];

export const useKYCDocuments = () => {
  const [submission, setSubmission] = useState<KYCSubmission | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDocuments = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setSubmission(null);
        return;
      }

      const { data: documents, error: fetchError } = await supabase
        .from('kyc_documents')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (fetchError) {
        throw fetchError;
      }

      // Get the latest document for each type
      const latestDocs: Record<string, KYCDocument> = {};
      for (const doc of (documents || [])) {
        if (!latestDocs[doc.document_type]) {
          latestDocs[doc.document_type] = doc as KYCDocument;
        }
      }

      const docList = Object.values(latestDocs);
      const submittedTypes = Object.keys(latestDocs);
      const missingDocuments = REQUIRED_DOCUMENTS.filter(type => !submittedTypes.includes(type));
      const hasAllDocuments = missingDocuments.length === 0;

      // Determine overall status
      let overallStatus: KYCSubmission['overallStatus'] = 'none';
      
      if (docList.length === 0) {
        overallStatus = 'none';
      } else if (!hasAllDocuments) {
        overallStatus = 'partial';
      } else {
        // Check statuses of all documents
        const statuses = docList.map(d => d.status);
        
        if (statuses.every(s => s === 'approved')) {
          overallStatus = 'approved';
        } else if (statuses.some(s => s === 'rejected')) {
          overallStatus = 'rejected';
        } else if (statuses.some(s => s === 'revision_requested')) {
          overallStatus = 'revision_requested';
        } else if (statuses.some(s => s === 'pending')) {
          overallStatus = 'pending';
        }
      }

      const documentsNeedingRevision = docList.filter(d => d.status === 'revision_requested');

      setSubmission({
        documents: docList,
        overallStatus,
        hasAllDocuments,
        missingDocuments,
        documentsNeedingRevision
      });
    } catch (err) {
      console.error('Error fetching KYC documents:', err);
      setError('Failed to fetch KYC documents');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  return {
    submission,
    loading,
    error,
    refetch: fetchDocuments
  };
};
