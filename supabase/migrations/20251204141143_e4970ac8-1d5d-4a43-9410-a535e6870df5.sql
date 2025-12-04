-- Add preferred_tasker_id column to tasks table for rebook functionality
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS preferred_tasker_id uuid;

-- Add index for faster lookups
CREATE INDEX IF NOT EXISTS idx_tasks_preferred_tasker ON public.tasks(preferred_tasker_id) WHERE preferred_tasker_id IS NOT NULL;

-- Create function to notify preferred tasker when a task is created
CREATE OR REPLACE FUNCTION public.notify_preferred_tasker()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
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
  END IF;
  
  RETURN NEW;
END;
$function$;

-- Create trigger for notifying preferred tasker on task insert
DROP TRIGGER IF EXISTS notify_preferred_tasker_on_insert ON public.tasks;
CREATE TRIGGER notify_preferred_tasker_on_insert
AFTER INSERT ON public.tasks
FOR EACH ROW
EXECUTE FUNCTION public.notify_preferred_tasker();