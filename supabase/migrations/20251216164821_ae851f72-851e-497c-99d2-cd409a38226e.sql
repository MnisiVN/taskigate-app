-- Backfill status history for existing tasks
-- This inserts the initial 'open' status using created_at, 
-- and the current status using updated_at (if different from open)

-- First, insert the initial 'open' status for all tasks
INSERT INTO public.task_status_history (task_id, status, changed_at, changed_by)
SELECT 
  id as task_id,
  'open' as status,
  created_at as changed_at,
  client_id as changed_by
FROM public.tasks
WHERE NOT EXISTS (
  SELECT 1 FROM public.task_status_history h 
  WHERE h.task_id = tasks.id
);

-- Now insert current status if it's different from 'open'
-- This captures at minimum the current state
INSERT INTO public.task_status_history (task_id, status, changed_at, changed_by)
SELECT 
  id as task_id,
  status::TEXT as status,
  updated_at as changed_at,
  NULL as changed_by
FROM public.tasks
WHERE status != 'open'
AND NOT EXISTS (
  SELECT 1 FROM public.task_status_history h 
  WHERE h.task_id = tasks.id AND h.status = tasks.status::TEXT
);

-- For tasks that are 'assigned' or beyond, insert intermediate 'assigned' status
-- using a timestamp between created_at and updated_at
INSERT INTO public.task_status_history (task_id, status, changed_at, changed_by)
SELECT 
  id as task_id,
  'assigned' as status,
  created_at + (updated_at - created_at) * 0.25 as changed_at,
  NULL as changed_by
FROM public.tasks
WHERE status IN ('in_progress', 'completion_requested', 'awaiting_review', 'completed', 'funded')
AND NOT EXISTS (
  SELECT 1 FROM public.task_status_history h 
  WHERE h.task_id = tasks.id AND h.status = 'assigned'
);

-- For tasks that are 'in_progress' or beyond, insert intermediate 'in_progress' status
INSERT INTO public.task_status_history (task_id, status, changed_at, changed_by)
SELECT 
  id as task_id,
  'in_progress' as status,
  created_at + (updated_at - created_at) * 0.5 as changed_at,
  NULL as changed_by
FROM public.tasks
WHERE status IN ('completion_requested', 'awaiting_review', 'completed')
AND NOT EXISTS (
  SELECT 1 FROM public.task_status_history h 
  WHERE h.task_id = tasks.id AND h.status = 'in_progress'
);