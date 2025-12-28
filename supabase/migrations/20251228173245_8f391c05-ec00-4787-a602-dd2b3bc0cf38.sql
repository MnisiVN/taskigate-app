-- Create job_runs table to track scheduled job execution history
CREATE TABLE public.job_runs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  job_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'running',
  started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE,
  items_processed INTEGER DEFAULT 0,
  errors_count INTEGER DEFAULT 0,
  result_summary JSONB DEFAULT '{}'::jsonb,
  error_details TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create index for efficient queries
CREATE INDEX idx_job_runs_job_name ON public.job_runs(job_name);
CREATE INDEX idx_job_runs_started_at ON public.job_runs(started_at DESC);
CREATE INDEX idx_job_runs_status ON public.job_runs(status);

-- Enable Row Level Security
ALTER TABLE public.job_runs ENABLE ROW LEVEL SECURITY;

-- Only admins can view job runs
CREATE POLICY "Admins can view all job runs"
ON public.job_runs
FOR SELECT
USING (get_user_role(auth.uid()) = 'admin'::app_role);

-- System can insert and update job runs (edge functions use service role)
CREATE POLICY "System can insert job runs"
ON public.job_runs
FOR INSERT
WITH CHECK (true);

CREATE POLICY "System can update job runs"
ON public.job_runs
FOR UPDATE
USING (true);

-- Add comment for documentation
COMMENT ON TABLE public.job_runs IS 'Tracks execution history of scheduled background jobs';