-- Add UPDATE policy for users to update their own KYC documents
CREATE POLICY "Users can update own KYC documents" 
ON public.kyc_documents 
FOR UPDATE 
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Add DELETE policy for users to delete their own KYC documents (for re-submission)
CREATE POLICY "Users can delete own KYC documents" 
ON public.kyc_documents 
FOR DELETE 
USING (auth.uid() = user_id);

-- Add storage policies for admins to manage KYC documents
CREATE POLICY "Admins can update KYC documents in storage"
ON storage.objects FOR UPDATE
USING (bucket_id = 'kyc-documents' AND has_role(auth.uid(), 'admin'))
WITH CHECK (bucket_id = 'kyc-documents' AND has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete KYC documents in storage"
ON storage.objects FOR DELETE
USING (bucket_id = 'kyc-documents' AND has_role(auth.uid(), 'admin'));

-- Add storage policy for users to update their own KYC documents
CREATE POLICY "Users can update their own KYC documents in storage"
ON storage.objects FOR UPDATE
USING (bucket_id = 'kyc-documents' AND (auth.uid())::text = (storage.foldername(name))[1])
WITH CHECK (bucket_id = 'kyc-documents' AND (auth.uid())::text = (storage.foldername(name))[1]);

-- Add storage policy for users to delete their own KYC documents
CREATE POLICY "Users can delete their own KYC documents in storage"
ON storage.objects FOR DELETE
USING (bucket_id = 'kyc-documents' AND (auth.uid())::text = (storage.foldername(name))[1]);