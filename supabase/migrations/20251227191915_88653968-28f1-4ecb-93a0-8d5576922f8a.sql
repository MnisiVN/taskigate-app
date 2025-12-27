-- Create storage bucket for category images
INSERT INTO storage.buckets (id, name, public)
VALUES ('category-images', 'category-images', true)
ON CONFLICT (id) DO NOTHING;

-- Add image_url column to service_categories
ALTER TABLE public.service_categories 
ADD COLUMN IF NOT EXISTS image_url text;

-- Create RLS policies for category-images bucket
-- Allow public read access
CREATE POLICY "Anyone can view category images"
ON storage.objects FOR SELECT
USING (bucket_id = 'category-images');

-- Allow admins to manage category images
CREATE POLICY "Admins can manage category images"
ON storage.objects FOR ALL
USING (bucket_id = 'category-images' AND get_user_role(auth.uid()) = 'admin'::app_role)
WITH CHECK (bucket_id = 'category-images' AND get_user_role(auth.uid()) = 'admin'::app_role);