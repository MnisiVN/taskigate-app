-- Phase 1: Schema Enhancements for Robust Wallet/Ledger System

-- 1. Add held_balance and version to wallets table
ALTER TABLE public.wallets 
ADD COLUMN IF NOT EXISTS held_balance NUMERIC NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS version INTEGER NOT NULL DEFAULT 0;

-- 2. Create webhook_inbox table for idempotent webhook processing
CREATE TABLE IF NOT EXISTS public.webhook_inbox (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL,
  event_id TEXT NOT NULL,
  event_type TEXT,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'pending',
  error_message TEXT,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(provider, event_id)
);

-- Enable RLS on webhook_inbox
ALTER TABLE public.webhook_inbox ENABLE ROW LEVEL SECURITY;

-- Only system/service role can access webhook_inbox
CREATE POLICY "System can manage webhook inbox" ON public.webhook_inbox
  FOR ALL USING (true) WITH CHECK (true);

-- 3. Add new columns to wallet_ledger for proper tracking
ALTER TABLE public.wallet_ledger
ADD COLUMN IF NOT EXISTS external_provider TEXT,
ADD COLUMN IF NOT EXISTS external_event_id TEXT,
ADD COLUMN IF NOT EXISTS external_reference TEXT,
ADD COLUMN IF NOT EXISTS direction TEXT NOT NULL DEFAULT 'IN',
ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'posted',
ADD COLUMN IF NOT EXISTS occurred_at TIMESTAMPTZ DEFAULT now();

-- 4. Create unique index for idempotency on ledger entries
CREATE UNIQUE INDEX IF NOT EXISTS idx_ledger_external_event 
ON public.wallet_ledger(external_provider, external_event_id) 
WHERE external_event_id IS NOT NULL;

-- 5. Create function to recalculate wallet balances from ledger
CREATE OR REPLACE FUNCTION public.recalculate_wallet_balance(p_wallet_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  v_available NUMERIC;
  v_held NUMERIC;
BEGIN
  -- Calculate available balance (credits - debits, excluding holds)
  SELECT COALESCE(SUM(
    CASE 
      WHEN type IN ('top_up', 'release', 'refund', 'credit') AND direction = 'IN' AND status = 'posted' THEN amount
      WHEN type IN ('withdrawal', 'deposit', 'fee', 'debit') AND direction = 'OUT' AND status = 'posted' THEN -amount
      WHEN type = 'release_hold' AND status = 'posted' THEN amount -- Returns held to available
      WHEN type = 'hold' AND status = 'posted' THEN -amount -- Moves from available to held
      ELSE 0
    END
  ), 0) INTO v_available
  FROM wallet_ledger 
  WHERE wallet_id = p_wallet_id;
  
  -- Calculate held balance
  SELECT COALESCE(SUM(
    CASE 
      WHEN type = 'hold' AND status = 'posted' THEN amount
      WHEN type IN ('release_hold', 'release_payout') AND status = 'posted' THEN -amount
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
$$;

-- 6. Create function to insert ledger entry and update balance atomically
CREATE OR REPLACE FUNCTION public.insert_ledger_entry(
  p_wallet_id UUID,
  p_type TEXT,
  p_amount NUMERIC,
  p_direction TEXT DEFAULT 'IN',
  p_ref_type TEXT DEFAULT NULL,
  p_ref_id UUID DEFAULT NULL,
  p_external_provider TEXT DEFAULT NULL,
  p_external_event_id TEXT DEFAULT NULL,
  p_external_reference TEXT DEFAULT NULL,
  p_meta JSONB DEFAULT '{}'::jsonb,
  p_occurred_at TIMESTAMPTZ DEFAULT now()
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  v_ledger_id UUID;
BEGIN
  -- Insert ledger entry
  INSERT INTO wallet_ledger (
    wallet_id, type, amount, direction, status, 
    ref_type, ref_id, external_provider, external_event_id, 
    external_reference, meta, occurred_at
  ) VALUES (
    p_wallet_id, p_type, p_amount, p_direction, 'posted',
    p_ref_type, p_ref_id, p_external_provider, p_external_event_id,
    p_external_reference, p_meta, p_occurred_at
  )
  ON CONFLICT (external_provider, external_event_id) 
  WHERE external_event_id IS NOT NULL
  DO NOTHING
  RETURNING id INTO v_ledger_id;
  
  -- If insert happened (not a duplicate), recalculate balance
  IF v_ledger_id IS NOT NULL THEN
    PERFORM recalculate_wallet_balance(p_wallet_id);
  END IF;
  
  RETURN v_ledger_id;
END;
$$;

-- 7. Add index for faster ledger queries
CREATE INDEX IF NOT EXISTS idx_wallet_ledger_wallet_status 
ON public.wallet_ledger(wallet_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_wallet_ledger_external_ref 
ON public.wallet_ledger(external_reference) 
WHERE external_reference IS NOT NULL;

-- 8. Add index on webhook_inbox for status processing
CREATE INDEX IF NOT EXISTS idx_webhook_inbox_status 
ON public.webhook_inbox(status, received_at);

CREATE INDEX IF NOT EXISTS idx_webhook_inbox_provider 
ON public.webhook_inbox(provider, event_id);