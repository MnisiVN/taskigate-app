-- Phase 1.3: Migrate existing data to new status values

-- Migrate tasks with 'assigned' status based on escrow status
-- Tasks without funded escrow -> assigned_not_funded
UPDATE tasks 
SET status = 'assigned_not_funded', updated_at = now()
WHERE status = 'assigned' 
  AND id NOT IN (
    SELECT ref_id FROM escrows 
    WHERE ref_type = 'task' 
    AND status IN ('escrow_funded', 'started', 'releasable', 'released')
  );

-- Tasks with funded escrow -> assigned_funded
UPDATE tasks 
SET status = 'assigned_funded', updated_at = now()
WHERE status = 'assigned' 
  AND id IN (
    SELECT ref_id FROM escrows 
    WHERE ref_type = 'task' 
    AND status IN ('escrow_funded', 'started')
  );

-- Migrate tasks with 'funded' status to 'assigned_funded'
UPDATE tasks 
SET status = 'assigned_funded', updated_at = now()
WHERE status = 'funded';

-- Migrate tasks with 'in_escrow' status to 'assigned_funded'
UPDATE tasks 
SET status = 'assigned_funded', updated_at = now()
WHERE status = 'in_escrow';

-- Migrate escrows with 'started' to 'in_progress'
UPDATE escrows 
SET status = 'in_progress', updated_at = now()
WHERE status = 'started';

-- Update the accept_bid_and_create_escrow function to use new status
CREATE OR REPLACE FUNCTION public.accept_bid_and_create_escrow(
  p_bid_id uuid, 
  p_tradesafe_transaction_id text, 
  p_escrow_amount numeric, 
  p_platform_fee_percent numeric DEFAULT NULL::numeric
)
RETURNS TABLE(bid_id uuid, task_id uuid, tasker_id uuid, client_id uuid, escrow_id uuid)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_task_id UUID;
  v_tasker_id UUID;
  v_client_id UUID;
  v_escrow_id UUID;
BEGIN
  -- Get bid and task info
  SELECT b.task_id, b.tasker_id, t.client_id
  INTO v_task_id, v_tasker_id, v_client_id
  FROM bids b
  JOIN tasks t ON t.id = b.task_id
  WHERE b.id = p_bid_id;

  IF v_task_id IS NULL THEN
    RAISE EXCEPTION 'Bid not found';
  END IF;

  -- Update bid status
  UPDATE bids 
  SET status = 'accepted', updated_at = now()
  WHERE id = p_bid_id;

  -- Reject other pending bids
  UPDATE bids
  SET status = 'rejected', updated_at = now()
  WHERE bids.task_id = v_task_id
    AND bids.id != p_bid_id
    AND bids.status = 'pending';

  -- Update task to assigned_not_funded (payment pending)
  UPDATE tasks
  SET accepted_bid_id = p_bid_id,
      status = 'assigned_not_funded',
      updated_at = now()
  WHERE tasks.id = v_task_id;

  -- Create escrow with platform fee percentage
  INSERT INTO escrows (
    ref_type,
    ref_id,
    payer_id,
    payee_id,
    amount,
    provider_ref,
    status,
    platform_fee_percent
  )
  VALUES (
    'task',
    v_task_id,
    v_client_id,
    v_tasker_id,
    p_escrow_amount,
    p_tradesafe_transaction_id,
    'pending_deposit',
    p_platform_fee_percent
  )
  RETURNING id INTO v_escrow_id;

  -- Return all IDs
  RETURN QUERY SELECT 
    p_bid_id,
    v_task_id,
    v_tasker_id,
    v_client_id,
    v_escrow_id;
END;
$function$;

-- Drop the old overload that doesn't have platform_fee_percent parameter
DROP FUNCTION IF EXISTS public.accept_bid_and_create_escrow(uuid, text, numeric);

-- Update notify_task_status_change to handle new statuses
CREATE OR REPLACE FUNCTION public.notify_task_status_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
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
    WHEN 'assigned_not_funded' THEN
      v_status_text := 'assigned - awaiting payment';
      v_notification_type := 'task_assigned';
    WHEN 'assigned_funded' THEN
      v_status_text := 'funded and ready to start';
      v_notification_type := 'task_status_changed';
    WHEN 'assigned' THEN
      v_status_text := 'assigned';
      v_notification_type := 'task_assigned';
    WHEN 'in_progress' THEN
      v_status_text := 'in progress';
      v_notification_type := 'task_status_changed';
    WHEN 'awaiting_review' THEN
      v_status_text := 'awaiting your approval';
      v_notification_type := 'completion_requested';
    WHEN 'in_escrow' THEN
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
    IF NEW.status = 'awaiting_review' THEN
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
    ELSIF NEW.status = 'assigned_funded' THEN
      PERFORM create_notification(
        v_tasker_id,
        v_notification_type,
        'Payment Received - Ready to Start!',
        'Task "' || NEW.title || '" has been funded. You can now start work.',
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
$function$;