-- Update the notify_preferred_tasker function to also send a message
CREATE OR REPLACE FUNCTION public.notify_preferred_tasker()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_client_name TEXT;
BEGIN
  -- Only notify if there's a preferred tasker
  IF NEW.preferred_tasker_id IS NOT NULL THEN
    -- Get client name
    SELECT COALESCE(first_name || ' ' || last_name, 'A client') INTO v_client_name
    FROM public.profiles WHERE user_id = NEW.client_id;
    
    -- Create notification for the preferred tasker
    PERFORM create_notification(
      NEW.preferred_tasker_id,
      'new_bid',
      'You''re Invited to Bid!',
      v_client_name || ' wants you to bid on "' || NEW.title || '"',
      NEW.id,
      NULL,
      jsonb_build_object('preferred_tasker', true)
    );
    
    -- Send a message to the task thread
    INSERT INTO public.messages (
      thread_id,
      thread_type,
      sender_id,
      body
    ) VALUES (
      NEW.id,
      'task',
      NEW.client_id,
      'Hi! I''ve worked with you before and would love to have you bid on this task. You have a 24-hour exclusive window before other taskers can see it. Looking forward to your bid!'
    );
  END IF;
  
  RETURN NEW;
END;
$$;

-- Drop the existing trigger if it exists and recreate
DROP TRIGGER IF EXISTS on_task_created_notify_preferred ON public.tasks;
CREATE TRIGGER on_task_created_notify_preferred
  AFTER INSERT ON public.tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_preferred_tasker();

-- Create a helper function to check if task is in exclusive window
CREATE OR REPLACE FUNCTION public.is_task_in_exclusive_window(task_row tasks)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT 
    task_row.preferred_tasker_id IS NOT NULL 
    AND task_row.created_at > (now() - interval '24 hours')
$$;

-- Drop existing open tasks policy and recreate with exclusive window logic
DROP POLICY IF EXISTS "Authenticated users can view open tasks" ON public.tasks;

CREATE POLICY "Authenticated users can view open tasks" 
ON public.tasks 
FOR SELECT 
USING (
  (status = 'open'::task_status) 
  AND (auth.uid() IS NOT NULL)
  AND (
    -- Either no preferred tasker (open to all)
    preferred_tasker_id IS NULL
    -- Or the current user IS the preferred tasker
    OR preferred_tasker_id = auth.uid()
    -- Or the 24-hour exclusive window has passed
    OR created_at <= (now() - interval '24 hours')
  )
);