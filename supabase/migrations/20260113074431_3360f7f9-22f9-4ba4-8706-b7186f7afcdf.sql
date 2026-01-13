-- Backfill missing ledger entries for task 9cde8320-f663-4701-aa95-2dbd88e914ef
DO $$
DECLARE
  v_wallet_id UUID := '21d0dd1e-3f13-4b5d-84a1-1bdb773082b9';
  v_escrow_id UUID := 'af6b976d-c842-4b85-a56d-9fff56f384b5';
  v_task_id UUID := '9cde8320-f663-4701-aa95-2dbd88e914ef';
  v_gross_amount NUMERIC := 1070.00;
  v_platform_fee_percent NUMERIC := 14.0;
  v_platform_fee NUMERIC;
  v_net_amount NUMERIC;
  v_event_base TEXT;
  v_result UUID;
BEGIN
  v_platform_fee := v_gross_amount * (v_platform_fee_percent / 100);
  v_net_amount := v_gross_amount - v_platform_fee;
  v_event_base := 'backfill-' || v_task_id::text || '-' || extract(epoch from now())::text;
  
  RAISE NOTICE 'Backfilling ledger: gross=%, fee=%, net=%', v_gross_amount, v_platform_fee, v_net_amount;

  -- 1. Release hold entry (NET amount OUT from held)
  SELECT insert_ledger_entry(
    v_wallet_id,
    'release_hold',
    v_net_amount,
    'OUT',
    'escrow',
    v_escrow_id,
    'BACKFILL',
    v_event_base || '-release-hold',
    NULL,
    jsonb_build_object(
      'task_id', v_task_id,
      'escrow_id', v_escrow_id,
      'backfill', true,
      'backfill_reason', 'webhook processed before edge function deployment',
      'gross_amount', v_gross_amount,
      'platform_fee', v_platform_fee,
      'net_amount', v_net_amount
    ),
    NOW()
  ) INTO v_result;
  RAISE NOTICE 'Release hold entry: %', v_result;

  -- 2. Release entry (NET amount IN to available)
  SELECT insert_ledger_entry(
    v_wallet_id,
    'release',
    v_net_amount,
    'IN',
    'task',
    v_task_id,
    'BACKFILL',
    v_event_base || '-release',
    NULL,
    jsonb_build_object(
      'task_id', v_task_id,
      'escrow_id', v_escrow_id,
      'backfill', true,
      'backfill_reason', 'webhook processed before edge function deployment',
      'gross_amount', v_gross_amount,
      'platform_fee', v_platform_fee,
      'net_amount', v_net_amount
    ),
    NOW()
  ) INTO v_result;
  RAISE NOTICE 'Release entry: %', v_result;

  -- 3. Fee entry (platform fee OUT)
  SELECT insert_ledger_entry(
    v_wallet_id,
    'fee',
    v_platform_fee,
    'OUT',
    'task',
    v_task_id,
    'BACKFILL',
    v_event_base || '-fee',
    NULL,
    jsonb_build_object(
      'task_id', v_task_id,
      'escrow_id', v_escrow_id,
      'backfill', true,
      'backfill_reason', 'webhook processed before edge function deployment',
      'fee_type', 'platform_fee',
      'gross_amount', v_gross_amount
    ),
    NOW()
  ) INTO v_result;
  RAISE NOTICE 'Fee entry: %', v_result;

END $$;