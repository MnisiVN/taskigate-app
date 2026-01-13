-- Fix recalculate_wallet_balance to only count holds for active escrows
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
  SELECT COALESCE(SUM(
    CASE 
      WHEN type IN ('top_up', 'release', 'refund', 'credit') AND direction = 'IN' AND status = 'posted' THEN amount
      WHEN type IN ('withdrawal', 'deposit', 'fee', 'debit') AND direction = 'OUT' AND status = 'posted' THEN -amount
      ELSE 0
    END
  ), 0) INTO v_available
  FROM wallet_ledger 
  WHERE wallet_id = p_wallet_id;
  
  -- Calculate held balance from ACTIVE escrows only
  -- We join to escrows table to only count hold entries where the escrow is still active
  SELECT COALESCE(SUM(wl.amount), 0) INTO v_held
  FROM wallet_ledger wl
  JOIN escrows e ON e.id = wl.ref_id
  WHERE wl.wallet_id = p_wallet_id
    AND wl.type = 'hold'
    AND wl.direction = 'IN'
    AND wl.status = 'posted'
    AND e.status IN ('escrow_funded', 'in_progress', 'started');  -- Only active escrows
  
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

-- Now recalculate all wallets with active escrows
DO $$
DECLARE
  wallet_record RECORD;
BEGIN
  FOR wallet_record IN 
    SELECT w.id, w.user_id
    FROM wallets w
    WHERE EXISTS (
      SELECT 1 FROM escrows e 
      WHERE e.payee_id = w.user_id 
        AND e.status IN ('escrow_funded', 'in_progress', 'started')
    )
  LOOP
    PERFORM recalculate_wallet_balance(wallet_record.id);
    RAISE NOTICE 'Recalculated wallet % for user %', wallet_record.id, wallet_record.user_id;
  END LOOP;
END $$;