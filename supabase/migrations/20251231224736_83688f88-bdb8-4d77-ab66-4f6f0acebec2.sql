-- Fix any stuck reconciliation runs
UPDATE public.reconciliation_runs 
SET status = 'failed', 
    completed_at = NOW()
WHERE status = 'running' 
AND started_at < NOW() - INTERVAL '5 minutes';