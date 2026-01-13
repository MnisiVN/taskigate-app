-- ====================================================================
-- FIX HELD BALANCE CALCULATION
-- ====================================================================
-- Problem: Dual system conflict between:
--   1. Database trigger using GROSS escrow amounts
--   2. Ledger-based calculation that should use NET amounts
-- Also: Hold entries are incorrectly storing GROSS instead of NET
-- ====================================================================

-- Step 1: Drop the conflicting trigger that overwrites ledger-calculated values
DROP TRIGGER IF EXISTS escrow_held_balance_trigger ON escrows;
DROP FUNCTION IF EXISTS update_tasker_held_balance();

-- Step 2: Delete all existing hold entries (they're using wrong amounts - GROSS instead of NET)
-- We'll recreate them with correct NET amounts
DELETE FROM wallet_ledger 
WHERE type = 'hold' 
  AND ref_id IN (
    SELECT id FROM escrows 
    WHERE status IN ('escrow_funded', 'in_progress', 'started')
  );

-- Step 3: Create new hold entries with correct NET amounts for all active escrows
INSERT INTO wallet_ledger (
  wallet_id, 
  type, 
  amount, 
  direction, 
  status,
  ref_type, 
  ref_id, 
  external_provider, 
  external_event_id,
  meta,
  occurred_at
)
SELECT 
  w.id as wallet_id,
  'hold'::wallet_entry_type as type,
  e.amount * (1 - COALESCE(e.platform_fee_percent, 14) / 100) as amount, -- NET amount
  'IN' as direction,
  'posted' as status,
  'escrow' as ref_type,
  e.id as ref_id,
  'BACKFILL' as external_provider,
  'backfill-hold-' || e.id::text || '-' || extract(epoch from now())::text as external_event_id,
  jsonb_build_object(
    'task_id', e.ref_id,
    'escrow_id', e.id,
    'backfill', true,
    'backfill_reason', 'recreated with NET amount (was GROSS)',
    'gross_amount', e.amount,
    'platform_fee_percent', COALESCE(e.platform_fee_percent, 14),
    'net_amount', e.amount * (1 - COALESCE(e.platform_fee_percent, 14) / 100)
  ) as meta,
  e.created_at as occurred_at
FROM escrows e
JOIN wallets w ON w.user_id = e.payee_id
WHERE e.status IN ('escrow_funded', 'in_progress', 'started');

-- Step 4: Recalculate wallet balances for all affected wallets
DO $$
DECLARE
  wallet_record RECORD;
BEGIN
  FOR wallet_record IN 
    SELECT DISTINCT w.id 
    FROM wallets w
    WHERE EXISTS (
      SELECT 1 FROM escrows e 
      WHERE e.payee_id = w.user_id 
        AND e.status IN ('escrow_funded', 'in_progress', 'started')
    )
  LOOP
    PERFORM recalculate_wallet_balance(wallet_record.id);
    RAISE NOTICE 'Recalculated wallet: %', wallet_record.id;
  END LOOP;
END $$;

-- Step 5: Update the calculate_held_balance_from_escrows function to use NET amounts
-- (This function is used for verification, not for actual balance calculation)
CREATE OR REPLACE FUNCTION public.calculate_held_balance_from_escrows(p_user_id uuid)
 RETURNS numeric
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  -- Calculate NET held balance (after platform fees)
  SELECT COALESCE(SUM(amount * (1 - COALESCE(platform_fee_percent, 14) / 100)), 0)
  FROM escrows
  WHERE payee_id = p_user_id
    AND status IN ('escrow_funded', 'in_progress', 'started')
    AND ref_type = 'task';
$function$;