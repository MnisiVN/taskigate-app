
-- Fix missing release ledger entries for completed tasks
-- This backfills release entries for tasks that were completed but never had ledger entries created

-- First, insert missing release_hold entries (removing funds from held)
INSERT INTO wallet_ledger (wallet_id, type, amount, direction, status, ref_type, ref_id, external_provider, external_event_id, meta, occurred_at)
SELECT 
  w.id as wallet_id,
  'release_hold' as type,
  e.amount,
  'OUT' as direction,
  'posted' as status,
  'escrow' as ref_type,
  e.id as ref_id,
  'backfill_release_v1' as external_provider,
  'backfill-release-hold-' || e.id as external_event_id,
  jsonb_build_object(
    'task_id', t.id,
    'escrow_id', e.id,
    'backfill_reason', 'missing_release_entries',
    'backfilled_at', now()
  ) as meta,
  t.updated_at as occurred_at
FROM tasks t
JOIN bids b ON t.accepted_bid_id = b.id
JOIN escrows e ON e.ref_id = t.id AND e.ref_type = 'task'
JOIN wallets w ON w.user_id = b.tasker_id
WHERE t.status = 'completed'
  AND e.status = 'released'
  -- Only insert if release_hold doesn't already exist for this escrow
  AND NOT EXISTS (
    SELECT 1 FROM wallet_ledger wl 
    WHERE wl.wallet_id = w.id 
      AND wl.type = 'release_hold' 
      AND wl.ref_id = e.id
  )
ON CONFLICT (external_provider, external_event_id) WHERE external_event_id IS NOT NULL
DO NOTHING;

-- Second, insert missing release entries (adding funds to available)
INSERT INTO wallet_ledger (wallet_id, type, amount, direction, status, ref_type, ref_id, external_provider, external_event_id, meta, occurred_at)
SELECT 
  w.id as wallet_id,
  'release' as type,
  e.amount,
  'IN' as direction,
  'posted' as status,
  'task' as ref_type,
  t.id as ref_id,
  'backfill_release_v1' as external_provider,
  'backfill-release-' || t.id as external_event_id,
  jsonb_build_object(
    'task_id', t.id,
    'escrow_id', e.id,
    'backfill_reason', 'missing_release_entries',
    'backfilled_at', now()
  ) as meta,
  t.updated_at as occurred_at
FROM tasks t
JOIN bids b ON t.accepted_bid_id = b.id
JOIN escrows e ON e.ref_id = t.id AND e.ref_type = 'task'
JOIN wallets w ON w.user_id = b.tasker_id
WHERE t.status = 'completed'
  AND e.status = 'released'
  -- Only insert if release doesn't already exist for this task
  AND NOT EXISTS (
    SELECT 1 FROM wallet_ledger wl 
    WHERE wl.wallet_id = w.id 
      AND wl.type = 'release' 
      AND wl.ref_id = t.id
  )
ON CONFLICT (external_provider, external_event_id) WHERE external_event_id IS NOT NULL
DO NOTHING;

-- Now recalculate all affected wallet balances
DO $$
DECLARE
  wallet_record RECORD;
BEGIN
  FOR wallet_record IN 
    SELECT DISTINCT w.id as wallet_id
    FROM wallets w
    JOIN wallet_ledger wl ON wl.wallet_id = w.id
    WHERE wl.external_provider = 'backfill_release_v1'
  LOOP
    PERFORM recalculate_wallet_balance(wallet_record.wallet_id);
  END LOOP;
END $$;
