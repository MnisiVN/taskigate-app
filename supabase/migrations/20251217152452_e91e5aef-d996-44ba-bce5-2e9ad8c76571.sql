-- Function to process referral when a new user signs up
CREATE OR REPLACE FUNCTION public.process_referral(p_referral_code TEXT, p_referred_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_referrer_id UUID;
  v_referral_id UUID;
BEGIN
  -- Find the referral record with this code (where referred_id is null - meaning unused base code)
  SELECT referrer_id, id INTO v_referrer_id, v_referral_id
  FROM referrals
  WHERE referral_code = p_referral_code
    AND referred_id IS NULL
  LIMIT 1;
  
  -- If no matching code found, return false
  IF v_referrer_id IS NULL THEN
    RETURN FALSE;
  END IF;
  
  -- Don't allow self-referral
  IF v_referrer_id = p_referred_user_id THEN
    RETURN FALSE;
  END IF;
  
  -- Check if this user was already referred
  IF EXISTS (SELECT 1 FROM referrals WHERE referred_id = p_referred_user_id) THEN
    RETURN FALSE;
  END IF;
  
  -- Create a new referral record linking the referred user
  INSERT INTO referrals (
    referrer_id,
    referred_id,
    referral_code,
    status,
    created_at
  )
  VALUES (
    v_referrer_id,
    p_referred_user_id,
    p_referral_code,
    'signed_up',
    NOW()
  );
  
  -- Create notification for referrer
  PERFORM create_notification(
    v_referrer_id,
    'task_status_changed',
    'New Referral!',
    'Someone signed up using your referral link!',
    NULL,
    NULL,
    jsonb_build_object('referral', true)
  );
  
  RETURN TRUE;
END;
$$;