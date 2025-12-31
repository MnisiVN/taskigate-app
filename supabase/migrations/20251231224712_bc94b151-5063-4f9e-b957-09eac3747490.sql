-- Add result_summary column to reconciliation_runs table
ALTER TABLE public.reconciliation_runs 
ADD COLUMN IF NOT EXISTS result_summary JSONB DEFAULT '{}'::jsonb;