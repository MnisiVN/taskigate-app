-- Fix insert_ledger_entry to properly cast type to enum
CREATE OR REPLACE FUNCTION public.insert_ledger_entry(
  p_wallet_id uuid, 
  p_type text, 
  p_amount numeric, 
  p_direction text DEFAULT 'IN'::text, 
  p_ref_type text DEFAULT NULL::text, 
  p_ref_id uuid DEFAULT NULL::uuid, 
  p_external_provider text DEFAULT NULL::text, 
  p_external_event_id text DEFAULT NULL::text, 
  p_external_reference text DEFAULT NULL::text, 
  p_meta jsonb DEFAULT '{}'::jsonb, 
  p_occurred_at timestamp with time zone DEFAULT now()
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_ledger_id UUID;
BEGIN
  -- Insert ledger entry with proper enum cast
  INSERT INTO wallet_ledger (
    wallet_id, type, amount, direction, status, 
    ref_type, ref_id, external_provider, external_event_id, 
    external_reference, meta, occurred_at
  ) VALUES (
    p_wallet_id, p_type::wallet_entry_type, p_amount, p_direction, 'posted',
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
$function$;