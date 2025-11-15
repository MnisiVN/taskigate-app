-- Fix all notification triggers to use correct enum values and align with task statuses

-- First, let's update the notify_task_status_change trigger to use the correct notification types
CREATE OR REPLACE FUNCTION public.notify_task_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tasker_id UUID;
  v_status_text TEXT;
  v_notification_type notification_type;
BEGIN
  -- Only trigger on status changes, not other updates
  IF OLD.status = NEW.status THEN
    RETURN NEW;
  END IF;

  -- Get tasker ID if task is assigned
  IF NEW.accepted_bid_id IS NOT NULL THEN
    SELECT tasker_id INTO v_tasker_id 
    FROM public.bids WHERE id = NEW.accepted_bid_id;
  END IF;
  
  -- Map status to readable text and notification type
  CASE NEW.status
    WHEN 'open' THEN
      v_status_text := 'open for bids';
      v_notification_type := 'task_status_changed';
    WHEN 'assigned' THEN
      v_status_text := 'assigned';
      v_notification_type := 'task_assigned';
    WHEN 'inProgress' THEN
      v_status_text := 'in progress';
      v_notification_type := 'task_status_changed';
    WHEN 'completionRequested' THEN
      v_status_text := 'awaiting your approval';
      v_notification_type := 'completion_requested';
    WHEN 'inEscrow' THEN
      v_status_text := 'payment in escrow';
      v_notification_type := 'task_status_changed';
    WHEN 'funded' THEN
      v_status_text := 'funded and ready to start';
      v_notification_type := 'task_status_changed';
    WHEN 'completed' THEN
      v_status_text := 'completed';
      v_notification_type := 'task_completed';
    WHEN 'cancelled' THEN
      v_status_text := 'cancelled';
      v_notification_type := 'task_status_changed';
    WHEN 'disputed' THEN
      v_status_text := 'under dispute';
      v_notification_type := 'dispute_created';
    ELSE
      v_status_text := NEW.status::TEXT;
      v_notification_type := 'task_status_changed';
  END CASE;
  
  -- Notify client about status change
  PERFORM create_notification(
    NEW.client_id,
    v_notification_type,
    'Task Status Updated',
    'Your task "' || NEW.title || '" is now ' || v_status_text,
    NEW.id,
    NULL
  );
  
  -- Notify tasker if assigned and different from client
  IF v_tasker_id IS NOT NULL AND v_tasker_id != NEW.client_id THEN
    -- Customize message for tasker
    IF NEW.status = 'completionRequested' THEN
      PERFORM create_notification(
        v_tasker_id,
        v_notification_type,
        'Completion Requested',
        'You marked "' || NEW.title || '" as complete. Awaiting client approval.',
        NEW.id,
        NULL
      );
    ELSIF NEW.status = 'completed' THEN
      PERFORM create_notification(
        v_tasker_id,
        v_notification_type,
        'Task Completed!',
        'Task "' || NEW.title || '" is now complete. Payment will be released.',
        NEW.id,
        NULL
      );
    ELSE
      PERFORM create_notification(
        v_tasker_id,
        v_notification_type,
        'Task Status Updated',
        'Task "' || NEW.title || '" is now ' || v_status_text,
        NEW.id,
        NULL
      );
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;