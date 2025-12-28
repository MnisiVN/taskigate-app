-- Create table to store reconciliation run history
CREATE TABLE public.reconciliation_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source TEXT NOT NULL DEFAULT 'manual', -- 'manual' or 'scheduled'
  triggered_by UUID, -- admin user ID if manual, NULL if scheduled
  started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE,
  status TEXT NOT NULL DEFAULT 'running', -- 'running', 'completed', 'failed'
  reconciled INTEGER NOT NULL DEFAULT 0,
  discrepancies_count INTEGER NOT NULL DEFAULT 0,
  errors_count INTEGER NOT NULL DEFAULT 0,
  discrepancies JSONB NOT NULL DEFAULT '[]'::jsonb,
  errors JSONB NOT NULL DEFAULT '[]'::jsonb,
  filters JSONB, -- any filters used (userId, limit)
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.reconciliation_runs ENABLE ROW LEVEL SECURITY;

-- Admins can view all reconciliation runs
CREATE POLICY "Admins can view all reconciliation runs"
ON public.reconciliation_runs
FOR SELECT
USING (get_user_role(auth.uid()) = 'admin'::app_role);

-- System can insert reconciliation runs (edge functions)
CREATE POLICY "System can insert reconciliation runs"
ON public.reconciliation_runs
FOR INSERT
WITH CHECK (true);

-- System can update reconciliation runs
CREATE POLICY "System can update reconciliation runs"
ON public.reconciliation_runs
FOR UPDATE
USING (true);

-- Create index for faster queries
CREATE INDEX idx_reconciliation_runs_started_at ON public.reconciliation_runs(started_at DESC);
CREATE INDEX idx_reconciliation_runs_status ON public.reconciliation_runs(status);