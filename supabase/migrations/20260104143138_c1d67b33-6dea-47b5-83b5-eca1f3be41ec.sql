-- Create function to calculate held balance from active escrows
CREATE OR REPLACE FUNCTION public.calculate_held_balance_from_escrows(p_user_id uuid)
RETURNS NUMERIC
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT COALESCE(SUM(amount), 0)
  FROM escrows
  WHERE payee_id = p_user_id
    AND status IN ('escrow_funded', 'in_progress', 'started')
    AND ref_type = 'task';
$$;

-- Create trigger function to auto-update held_balance on escrow changes
CREATE OR REPLACE FUNCTION public.update_tasker_held_balance()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_payee_id UUID;
BEGIN
  -- Get the relevant payee_id
  v_payee_id := COALESCE(NEW.payee_id, OLD.payee_id);
  
  -- Update tasker's held_balance based on their active escrows
  UPDATE wallets 
  SET held_balance = (
    SELECT COALESCE(SUM(amount), 0)
    FROM escrows
    WHERE payee_id = v_payee_id
      AND status IN ('escrow_funded', 'in_progress', 'started')
      AND ref_type = 'task'
  ),
  version = version + 1,
  updated_at = now()
  WHERE user_id = v_payee_id;
  
  RETURN COALESCE(NEW, OLD);
END;
$$;

-- Create trigger on escrows table
DROP TRIGGER IF EXISTS escrow_held_balance_trigger ON escrows;
CREATE TRIGGER escrow_held_balance_trigger
AFTER INSERT OR UPDATE OF status OR DELETE ON escrows
FOR EACH ROW EXECUTE FUNCTION update_tasker_held_balance();

-- One-time fix: Update all current held balances from active escrows
UPDATE wallets w
SET held_balance = (
  SELECT COALESCE(SUM(e.amount), 0)
  FROM escrows e
  WHERE e.payee_id = w.user_id
    AND e.status IN ('escrow_funded', 'in_progress', 'started')
    AND e.ref_type = 'task'
),
version = version + 1,
updated_at = now();