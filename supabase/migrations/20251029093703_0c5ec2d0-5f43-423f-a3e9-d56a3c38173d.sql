-- Create RPC for atomic bid acceptance with escrow creation
CREATE OR REPLACE FUNCTION accept_bid_and_create_escrow(
  p_bid_id UUID,
  p_tradesafe_transaction_id TEXT,
  p_escrow_amount NUMERIC
)
RETURNS TABLE(
  bid_id UUID,
  task_id UUID,
  tasker_id UUID,
  client_id UUID,
  escrow_id UUID
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
  WHERE task_id = v_task_id
    AND id != p_bid_id
    AND status = 'pending';

  -- Update task
  UPDATE tasks
  SET accepted_bid_id = p_bid_id,
      status = 'assigned',
      updated_at = now()
  WHERE id = v_task_id;

  -- Create escrow
  INSERT INTO escrows (
    ref_type,
    ref_id,
    payer_id,
    payee_id,
    amount,
    provider_ref,
    status
  )
  VALUES (
    'task',
    v_task_id,
    v_client_id,
    v_tasker_id,
    p_escrow_amount,
    p_tradesafe_transaction_id,
    'pending_deposit'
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
$$;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_bids_task_id ON bids(task_id);
CREATE INDEX IF NOT EXISTS idx_bids_status ON bids(status);
CREATE INDEX IF NOT EXISTS idx_tasks_accepted_bid ON tasks(accepted_bid_id);
CREATE INDEX IF NOT EXISTS idx_escrows_ref_id ON escrows(ref_id);
CREATE INDEX IF NOT EXISTS idx_profiles_tradesafe_token ON profiles(tradesafe_token_id);