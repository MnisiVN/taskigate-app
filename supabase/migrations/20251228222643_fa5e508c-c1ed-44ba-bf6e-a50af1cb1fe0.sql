-- Add attachments column to amendments table for evidence photos
ALTER TABLE public.amendments
ADD COLUMN IF NOT EXISTS attachments JSONB DEFAULT '[]'::jsonb;