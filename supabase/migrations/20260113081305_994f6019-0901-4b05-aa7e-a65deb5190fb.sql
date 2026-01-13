-- Force recalculate all wallets with active escrows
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

-- Verify results
SELECT 
  w.user_id,
  w.balance,
  w.held_balance,
  calculate_held_balance_from_escrows(w.user_id) as expected_held
FROM wallets w
WHERE EXISTS (
  SELECT 1 FROM escrows e 
  WHERE e.payee_id = w.user_id 
    AND e.status IN ('escrow_funded', 'in_progress', 'started')
);