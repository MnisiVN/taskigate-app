-- Fix the notify_task_status_change trigger function to use correct enum values
-- The task_status enum uses camelCase (inProgress, completionRequested, etc.)
-- not snake_case (in_progress, completion_requested)

CREATE OR REPLACE FUNCTION public.notify_task_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tasker_id UUID;
  v_status_text TEXT;
BEGIN
  -- Get tasker ID if task is assigned
  IF NEW.accepted_bid_id IS NOT NULL THEN
    SELECT tasker_id INTO v_tasker_id 
    FROM public.bids WHERE id = NEW.accepted_bid_id;
  END IF;
  
  -- Map status to readable text using correct camelCase enum values
  v_status_text := CASE NEW.status
    WHEN 'assigned' THEN 'assigned to you'
    WHEN 'inProgress' THEN 'in progress'
    WHEN 'completionRequested' THEN 'awaiting completion'
    WHEN 'inEscrow' THEN 'payment in escrow'
    WHEN 'funded' THEN 'funded'
    WHEN 'completed' THEN 'completed'
    WHEN 'cancelled' THEN 'cancelled'
    WHEN 'disputed' THEN 'disputed'
    ELSE NEW.status::TEXT
  END;
  
  -- Notify client about status change
  PERFORM create_notification(
    NEW.client_id,
    'task_status_changed',
    'Task Status Updated',
    'Task "' || NEW.title || '" is now ' || v_status_text,
    NEW.id,
    NULL
  );
  
  -- Notify tasker if assigned
  IF v_tasker_id IS NOT NULL AND v_tasker_id != NEW.client_id THEN
    PERFORM create_notification(
      v_tasker_id,
      'task_status_changed',
      'Task Status Updated',
      'Task "' || NEW.title || '" is now ' || v_status_text,
      NEW.id,
      NULL
    );
  END IF;
  
  RETURN NEW;
END;
$$;