-- Add attachments column to bids table
ALTER TABLE public.bids
ADD COLUMN attachments text[] DEFAULT '{}';

-- Create storage bucket for bid attachments
INSERT INTO storage.buckets (id, name, public)
VALUES ('bid-attachments', 'bid-attachments', true)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload their own bid attachments
CREATE POLICY "Users can upload bid attachments"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'bid-attachments' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Allow anyone to view bid attachments (public bucket)
CREATE POLICY "Anyone can view bid attachments"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'bid-attachments');

-- Allow users to update their own bid attachments
CREATE POLICY "Users can update own bid attachments"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'bid-attachments' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Allow users to delete their own bid attachments
CREATE POLICY "Users can delete own bid attachments"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'bid-attachments' AND
  auth.uid()::text = (storage.foldername(name))[1]
);