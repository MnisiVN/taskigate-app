-- Add suspended_until column to profiles
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS suspended_until timestamp with time zone DEFAULT NULL;

-- Create function to auto-suspend on 3+ strikes
CREATE OR REPLACE FUNCTION public.auto_suspend_on_strikes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_active_count INTEGER;
BEGIN
  -- Only check on INSERT of new strikes
  IF TG_OP = 'INSERT' THEN
    -- Get active strike count for this user
    SELECT get_active_strike_count(NEW.user_id) INTO v_active_count;
    
    -- If 3 or more active strikes, suspend for 30 days
    IF v_active_count >= 3 THEN
      UPDATE public.profiles
      SET suspended_until = now() + interval '30 days',
          updated_at = now()
      WHERE user_id = NEW.user_id;
      
      -- Notify the user about suspension
      PERFORM create_notification(
        NEW.user_id,
        'task_status_changed',
        'Account Suspended',
        'Your account has been suspended for 30 days due to reaching 3 active strikes.',
        NULL,
        NULL,
        jsonb_build_object('suspension', true, 'suspended_until', (now() + interval '30 days')::text)
      );
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger
DROP TRIGGER IF EXISTS trigger_auto_suspend_on_strikes ON public.strikes;
CREATE TRIGGER trigger_auto_suspend_on_strikes
  AFTER INSERT ON public.strikes
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_suspend_on_strikes();

-- Create function to check if user is suspended
CREATE OR REPLACE FUNCTION public.is_user_suspended(p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = p_user_id
      AND suspended_until IS NOT NULL
      AND suspended_until > now()
  );
$$;

-- Update RLS policy for bids to prevent suspended taskers from bidding
DROP POLICY IF EXISTS "Taskers can create bids" ON public.bids;
CREATE POLICY "Taskers can create bids" 
ON public.bids 
FOR INSERT 
WITH CHECK (
  auth.uid() = tasker_id 
  AND NOT is_user_suspended(auth.uid())
);