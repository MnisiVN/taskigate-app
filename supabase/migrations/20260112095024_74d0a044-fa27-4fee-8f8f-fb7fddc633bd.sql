-- Migration to correct wallet ledger entries with proper platform fee calculations
-- and backfill missing hold entries

-- Step 1: Update existing release entries to reflect NET amounts (after platform fee)
-- We need to create adjustment entries for the difference

DO $$
DECLARE
  entry_record RECORD;
  escrow_record RECORD;
  platform_fee_pct NUMERIC;
  gross_amount NUMERIC;
  platform_fee NUMERIC;
  net_amount NUMERIC;
  recorded_amount NUMERIC;
  adjustment NUMERIC;
  adjustment_id UUID;
BEGIN
  -- Find all release entries that need adjustment
  FOR entry_record IN 
    SELECT 
      wl.id,
      wl.wallet_id,
      wl.amount,
      wl.ref_id,
      wl.external_event_id,
      wl.meta,
      wl.created_at
    FROM wallet_ledger wl
    WHERE wl.type = 'release'
      AND wl.direction = 'IN'
      AND wl.status = 'posted'
      -- Only entries that used gross amount (no platform_fee in meta)
      AND (wl.meta->>'platform_fee' IS NULL)
      -- Skip already adjusted entries
      AND NOT EXISTS (
        SELECT 1 FROM wallet_ledger adj 
        WHERE adj.type = 'fee' 
          AND adj.ref_id = wl.ref_id
          AND adj.external_provider LIKE '%CORRECTION%'
      )
  LOOP
    -- Get the escrow details for this entry
    SELECT e.amount, e.platform_fee_percent, e.id
    INTO escrow_record
    FROM escrows e
    JOIN tasks t ON e.ref_id = t.id AND e.ref_type = 'task'
    WHERE t.id = entry_record.ref_id::uuid
    LIMIT 1;

    IF escrow_record IS NOT NULL THEN
      platform_fee_pct := COALESCE(escrow_record.platform_fee_percent, 14);
      gross_amount := escrow_record.amount;
      platform_fee := gross_amount * (platform_fee_pct / 100.0);
      net_amount := gross_amount - platform_fee;
      recorded_amount := entry_record.amount;
      
      -- If the recorded amount equals gross, we need to adjust
      IF ABS(recorded_amount - gross_amount) < 0.01 AND platform_fee > 0 THEN
        adjustment := platform_fee;
        
        RAISE NOTICE 'Correcting entry % : gross=%, fee=%, net=%, recorded=%', 
          entry_record.id, gross_amount, platform_fee, net_amount, recorded_amount;
        
        -- Create a fee entry to correct the balance
        INSERT INTO wallet_ledger (
          wallet_id, type, amount, direction, status, 
          ref_type, ref_id, external_provider, external_event_id,
          meta, occurred_at
        ) VALUES (
          entry_record.wallet_id,
          'fee',
          adjustment,
          'OUT',
          'posted',
          'task',
          entry_record.ref_id,
          'CORRECTION_PLATFORM_FEE',
          'correction-fee-' || entry_record.id,
          jsonb_build_object(
            'correction_for', entry_record.id,
            'original_amount', recorded_amount,
            'correct_net', net_amount,
            'platform_fee', platform_fee,
            'fee_percent', platform_fee_pct,
            'corrected_at', now()
          ),
          entry_record.created_at
        )
        ON CONFLICT (external_provider, external_event_id) WHERE external_event_id IS NOT NULL
        DO NOTHING
        RETURNING id INTO adjustment_id;
        
        IF adjustment_id IS NOT NULL THEN
          RAISE NOTICE 'Created fee adjustment entry: %', adjustment_id;
        END IF;
      END IF;
    END IF;
  END LOOP;
END $$;

-- Step 2: Also correct release_hold entries if they used gross instead of net
-- For release_hold, we track what was held. If hold used gross, release_hold should too
-- But for new entries, both will use net. This keeps existing data consistent.

-- Step 3: Backfill missing hold entries for funded/in-progress escrows
INSERT INTO wallet_ledger (
  wallet_id, type, amount, direction, status, 
  ref_type, ref_id, external_provider, external_event_id,
  meta, occurred_at
)
SELECT 
  w.id as wallet_id,
  'hold' as type,
  -- Use NET amount for new hold entries
  e.amount * (1 - COALESCE(e.platform_fee_percent, 14) / 100.0) as amount,
  'IN' as direction,
  'posted' as status,
  'escrow' as ref_type,
  e.id as ref_id,
  'BACKFILL_HOLD_V2' as external_provider,
  'backfill-hold-v2-' || e.id as external_event_id,
  jsonb_build_object(
    'task_id', t.id,
    'escrow_id', e.id,
    'gross_amount', e.amount,
    'platform_fee_percent', COALESCE(e.platform_fee_percent, 14),
    'net_amount', e.amount * (1 - COALESCE(e.platform_fee_percent, 14) / 100.0),
    'backfill_reason', 'missing_hold_entry',
    'backfilled_at', now()
  ) as meta,
  e.created_at as occurred_at
FROM tasks t
JOIN bids b ON t.accepted_bid_id = b.id
JOIN escrows e ON e.ref_id = t.id AND e.ref_type = 'task'
JOIN wallets w ON w.user_id = b.tasker_id
WHERE e.status IN ('escrow_funded', 'in_progress', 'started', 'releasable')
  -- Only insert if hold doesn't already exist for this escrow
  AND NOT EXISTS (
    SELECT 1 FROM wallet_ledger wl 
    WHERE wl.wallet_id = w.id 
      AND wl.type = 'hold' 
      AND wl.ref_id = e.id
  )
ON CONFLICT (external_provider, external_event_id) WHERE external_event_id IS NOT NULL
DO NOTHING;

-- Step 4: Recalculate all affected wallet balances
DO $$
DECLARE
  wallet_record RECORD;
BEGIN
  -- Recalculate balances for wallets with any correction entries
  FOR wallet_record IN 
    SELECT DISTINCT w.id as wallet_id
    FROM wallets w
    WHERE EXISTS (
      SELECT 1 FROM wallet_ledger wl 
      WHERE wl.wallet_id = w.id 
        AND (wl.external_provider LIKE '%CORRECTION%' OR wl.external_provider LIKE '%BACKFILL%')
    )
  LOOP
    PERFORM recalculate_wallet_balance(wallet_record.wallet_id);
    RAISE NOTICE 'Recalculated balance for wallet: %', wallet_record.wallet_id;
  END LOOP;
END $$;

-- Step 5: Fix the 3 unapplied discount amendments
-- Update escrow amounts for tasks that had discounts but escrow wasn't reduced
UPDATE escrows e
SET amount = e.amount - COALESCE(a.proposed_refund, 0)
FROM amendments a
JOIN tasks t ON a.task_id = t.id
WHERE e.ref_id = t.id
  AND e.ref_type = 'task'
  AND a.issue_type = 'discount'
  AND a.status IN ('resolved', 'amendment_approved')
  AND a.proposed_refund IS NOT NULL
  AND a.proposed_refund > 0
  -- Only update if escrow amount still matches original (discount not applied)
  AND e.amount = (SELECT b.amount FROM bids b WHERE b.id = t.accepted_bid_id)
  -- Don't update already released escrows
  AND e.status NOT IN ('released', 'refunded');
