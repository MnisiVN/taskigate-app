-- Add missing task detail columns
ALTER TABLE public.tasks
ADD COLUMN IF NOT EXISTS budget_type text,
ADD COLUMN IF NOT EXISTS min_budget numeric,
ADD COLUMN IF NOT EXISTS max_budget numeric,
ADD COLUMN IF NOT EXISTS hourly_rate numeric,
ADD COLUMN IF NOT EXISTS estimated_hours numeric,
ADD COLUMN IF NOT EXISTS date_option text,
ADD COLUMN IF NOT EXISTS specific_date timestamp with time zone,
ADD COLUMN IF NOT EXISTS has_preferred_time boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS preferred_time text,
ADD COLUMN IF NOT EXISTS location_type text DEFAULT 'in-person';