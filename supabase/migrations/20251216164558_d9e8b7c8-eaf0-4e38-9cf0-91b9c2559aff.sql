-- Create table to track task status history
CREATE TABLE public.task_status_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  changed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  changed_by UUID
);

-- Create index for efficient queries
CREATE INDEX idx_task_status_history_task_id ON public.task_status_history(task_id);
CREATE INDEX idx_task_status_history_changed_at ON public.task_status_history(task_id, changed_at);

-- Enable RLS
ALTER TABLE public.task_status_history ENABLE ROW LEVEL SECURITY;

-- Policy: Task participants can view history
CREATE POLICY "Task participants can view status history"
ON public.task_status_history
FOR SELECT
USING (is_task_participant(task_id, auth.uid()) OR is_task_owner(task_id, auth.uid()));

-- Policy: System can insert history entries
CREATE POLICY "System can insert status history"
ON public.task_status_history
FOR INSERT
WITH CHECK (true);

-- Create trigger function to log status changes
CREATE OR REPLACE FUNCTION public.log_task_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- On INSERT, log the initial status
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.task_status_history (task_id, status, changed_at, changed_by)
    VALUES (NEW.id, NEW.status::TEXT, NEW.created_at, NEW.client_id);
    RETURN NEW;
  END IF;
  
  -- On UPDATE, only log if status actually changed
  IF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO public.task_status_history (task_id, status, changed_at, changed_by)
    VALUES (NEW.id, NEW.status::TEXT, now(), NULL);
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger on tasks table
CREATE TRIGGER task_status_change_trigger
AFTER INSERT OR UPDATE ON public.tasks
FOR EACH ROW
EXECUTE FUNCTION public.log_task_status_change();