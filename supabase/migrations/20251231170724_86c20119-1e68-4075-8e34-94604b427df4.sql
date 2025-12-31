-- Drop the existing check constraint and add updated one with id_front and id_back
ALTER TABLE public.kyc_documents DROP CONSTRAINT kyc_documents_document_type_check;

ALTER TABLE public.kyc_documents ADD CONSTRAINT kyc_documents_document_type_check 
CHECK (document_type = ANY (ARRAY['id_front'::text, 'id_back'::text, 'selfie'::text, 'proof_of_address'::text]));