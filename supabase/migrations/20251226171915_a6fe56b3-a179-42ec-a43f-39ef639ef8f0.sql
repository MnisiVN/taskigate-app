-- Update the accept_bid_and_create_escrow function to store platform fee percentage
CREATE OR REPLACE FUNCTION public.accept_bid_and_create_escrow(
  p_bid_id uuid, 
  p_tradesafe_transaction_id text, 
  p_escrow_amount numeric,
  p_platform_fee_percent numeric DEFAULT NULL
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

  -- Update task
  UPDATE tasks
  SET accepted_bid_id = p_bid_id,
      status = 'assigned',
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