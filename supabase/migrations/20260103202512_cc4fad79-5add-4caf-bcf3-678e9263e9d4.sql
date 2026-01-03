-- Backfill hold entries for active escrows
DO $$
DECLARE
  escrow_rec RECORD;
  wallet_id_var UUID;
BEGIN
  FOR escrow_rec IN 
    SELECT e.id, e.payer_id, e.amount, e.ref_id, t.id as task_id
    FROM escrows e
    JOIN tasks t ON e.ref_id = t.id
    WHERE e.status IN ('escrow_funded', 'in_progress', 'releasable')
      AND e.ref_type = 'task'
  LOOP
    -- Get payer's wallet
    SELECT id INTO wallet_id_var FROM wallets WHERE user_id = escrow_rec.payer_id;
    
    IF wallet_id_var IS NOT NULL THEN
      -- Insert hold entry (idempotent using external_event_id)
      INSERT INTO wallet_ledger (
        wallet_id, type, amount, direction, status,
        ref_type, ref_id, external_provider, external_event_id, meta, occurred_at
      ) VALUES (
        wallet_id_var, 'hold', escrow_rec.amount, 'OUT', 'posted',
        'escrow', escrow_rec.id, 'BACKFILL', 'backfill-hold-' || escrow_rec.id,
        jsonb_build_object('task_id', escrow_rec.task_id, 'backfill', true),
        now()
      )
      ON CONFLICT (external_provider, external_event_id) WHERE external_event_id IS NOT NULL
      DO NOTHING;
      
      -- Recalculate wallet balance
      PERFORM recalculate_wallet_balance(wallet_id_var);
    END IF;
  END LOOP;
END $$;