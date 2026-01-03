-- Re-run held balance backfill for tasker pending earnings
-- This fixes the held balances that were reset by sync-wallet-balance

-- Step 1: Delete existing backfill entries to avoid duplicates
DELETE FROM wallet_ledger 
WHERE external_event_id LIKE 'backfill-tasker-hold-%';

-- Step 2: Reset all held_balance to 0 before recalculating
UPDATE wallets SET held_balance = 0;

-- Step 3: Create hold entries on TASKER wallets for active escrows
-- Active escrows = escrow_funded, in_progress, releasable (where money is being held)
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
  'hold' as type,
  e.amount as amount,
  'IN' as direction,  -- IN to tasker's held balance (pending earnings)
  'posted' as status,
  'escrow' as ref_type,
  e.id as ref_id,
  'backfill_v2' as external_provider,
  'backfill-tasker-hold-' || e.id as external_event_id,
  jsonb_build_object(
    'escrow_id', e.id,
    'escrow_status', e.status,
    'task_ref', e.ref_id,
    'backfill_reason', 'tasker_pending_earnings_v2',
    'backfilled_at', now()
  ) as meta,
  e.created_at as occurred_at
FROM escrows e
JOIN wallets w ON w.user_id = e.payee_id  -- TASKER wallet (payee = tasker)
WHERE e.status IN ('escrow_funded', 'in_progress', 'releasable')
  AND e.ref_type = 'task';

-- Step 4: Recalculate all wallet balances to reflect the new hold entries
DO $$
DECLARE
  wallet_record RECORD;
BEGIN
  FOR wallet_record IN SELECT id FROM wallets LOOP
    PERFORM recalculate_wallet_balance(wallet_record.id);
  END LOOP;
END $$;