
-- Fix held balance model: Move holds from client wallets to tasker wallets
-- The held balance represents "pending earnings" for taskers, not locked funds for clients

-- Step 1: Remove incorrect hold entries from client wallets (the backfill we just did)
DELETE FROM wallet_ledger 
WHERE type = 'hold' AND external_provider = 'BACKFILL';

-- Step 2: Reset all wallet held_balance to 0 (will recalculate after new entries)
UPDATE wallets SET held_balance = 0, version = version + 1 WHERE held_balance > 0;

-- Step 3: Create hold entries on TASKER wallets for each active escrow
DO $$
DECLARE
  escrow_rec RECORD;
  wallet_id_var UUID;
BEGIN
  FOR escrow_rec IN 
    SELECT e.id, e.payee_id as tasker_id, e.amount, e.ref_id, t.id as task_id
    FROM escrows e
    JOIN tasks t ON e.ref_id = t.id
    WHERE e.status IN ('escrow_funded', 'in_progress', 'releasable')
      AND e.ref_type = 'task'
  LOOP
    -- Get TASKER's wallet (payee, not payer)
    SELECT id INTO wallet_id_var FROM wallets WHERE user_id = escrow_rec.tasker_id;
    
    IF wallet_id_var IS NOT NULL THEN
      -- Insert hold entry on tasker's wallet (their pending earnings)
      INSERT INTO wallet_ledger (
        wallet_id, type, amount, direction, status,
        ref_type, ref_id, external_provider, external_event_id, meta, occurred_at
      ) VALUES (
        wallet_id_var, 'hold', escrow_rec.amount, 'IN', 'posted',
        'escrow', escrow_rec.id, 'BACKFILL', 'backfill-tasker-hold-' || escrow_rec.id,
        jsonb_build_object('task_id', escrow_rec.task_id, 'backfill', true, 'pending_earnings', true),
        now()
      )
      ON CONFLICT (external_provider, external_event_id) WHERE external_event_id IS NOT NULL
      DO NOTHING;
      
      -- Recalculate tasker's wallet balance
      PERFORM recalculate_wallet_balance(wallet_id_var);
    END IF;
  END LOOP;
END $$;

-- Step 4: Update recalculate_wallet_balance function to handle tasker-centric holds
CREATE OR REPLACE FUNCTION public.recalculate_wallet_balance(p_wallet_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_available NUMERIC;
  v_held NUMERIC;
BEGIN
  -- Calculate available balance
  -- Credits (IN): top_up, release, refund, credit
  -- Debits (OUT): withdrawal, deposit, fee, debit
  -- Hold moves to held_balance, release_hold returns from held
  SELECT COALESCE(SUM(
    CASE 
      WHEN type IN ('top_up', 'release', 'refund', 'credit') AND direction = 'IN' AND status = 'posted' THEN amount
      WHEN type IN ('withdrawal', 'deposit', 'fee', 'debit') AND direction = 'OUT' AND status = 'posted' THEN -amount
      ELSE 0
    END
  ), 0) INTO v_available
  FROM wallet_ledger 
  WHERE wallet_id = p_wallet_id;
  
  -- Calculate held balance (tasker's pending earnings from active escrows)
  -- hold IN = pending earnings added
  -- release_hold OUT = released to available (task complete)
  -- release_payout OUT = funds left the system (shouldn't affect tasker held)
  SELECT COALESCE(SUM(
    CASE 
      WHEN type = 'hold' AND direction = 'IN' AND status = 'posted' THEN amount
      WHEN type IN ('release_hold', 'release_payout') AND direction = 'OUT' AND status = 'posted' THEN -amount
      ELSE 0
    END
  ), 0) INTO v_held
  FROM wallet_ledger 
  WHERE wallet_id = p_wallet_id;
  
  -- Ensure non-negative
  IF v_available < 0 THEN v_available := 0; END IF;
  IF v_held < 0 THEN v_held := 0; END IF;
  
  -- Update wallet with row lock
  UPDATE wallets 
  SET balance = v_available,
      held_balance = v_held,
      version = version + 1,
      updated_at = now()
  WHERE id = p_wallet_id;
END;
$function$;
