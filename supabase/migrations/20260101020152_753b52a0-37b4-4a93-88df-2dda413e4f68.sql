-- Update all existing records from amendment_requested to issue_raised
UPDATE public.tasks SET status = 'issue_raised' WHERE status = 'amendment_requested';

-- Update task_status_history as well
UPDATE public.task_status_history SET status = 'issue_raised' WHERE status = 'amendment_requested';