-- Migrate existing tokens from provider_reference to tradesafe_token_id
UPDATE public.profiles 
SET tradesafe_token_id = provider_reference 
WHERE provider_reference IS NOT NULL 
  AND tradesafe_token_id IS NULL;

-- Drop provider_reference from profiles table (no longer needed)
ALTER TABLE public.profiles 
DROP COLUMN IF EXISTS provider_reference;

-- Drop provider_reference from wallets table (no longer needed)
ALTER TABLE public.wallets 
DROP COLUMN IF EXISTS provider_reference;

-- Update the get_or_create_user_token function to use tradesafe_token_id
DROP FUNCTION IF EXISTS public.get_or_create_user_token(uuid);

CREATE OR REPLACE FUNCTION public.get_or_create_user_token(user_uuid uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
    token_ref text;
BEGIN
    -- Check if user already has a token in their profile
    SELECT tradesafe_token_id INTO token_ref
    FROM public.profiles
    WHERE user_id = user_uuid AND tradesafe_token_id IS NOT NULL;
    
    RETURN token_ref;
END;
$$;