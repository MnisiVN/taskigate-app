-- Add revision_requested status support by allowing it in the status column
-- The status column is already a text type so we just need to document the valid values

-- Add a column to track revision request notes
ALTER TABLE public.kyc_documents 
ADD COLUMN IF NOT EXISTS revision_notes text,
ADD COLUMN IF NOT EXISTS revision_requested_at timestamp with time zone;

-- Add comment documenting valid status values
COMMENT ON COLUMN public.kyc_documents.status IS 'Valid values: pending, approved, rejected, revision_requested';