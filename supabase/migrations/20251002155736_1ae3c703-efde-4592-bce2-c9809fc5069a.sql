-- Migrate existing users to user_roles table
-- Insert roles for existing users from profiles table
INSERT INTO public.user_roles (user_id, role)
SELECT user_id, role
FROM public.profiles
WHERE user_id NOT IN (SELECT user_id FROM public.user_roles)
ON CONFLICT (user_id, role) DO NOTHING;

-- Ensure all users without a role get the default 'client' role
INSERT INTO public.user_roles (user_id, role)
SELECT user_id, 'client'::app_role
FROM public.profiles
WHERE user_id NOT IN (SELECT user_id FROM public.user_roles)
ON CONFLICT (user_id, role) DO NOTHING;

-- Update handle_new_user function to ensure it properly creates user_roles
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
BEGIN
    -- Create profile with new fields
    INSERT INTO public.profiles (
        user_id, 
        first_name, 
        last_name,
        location,
        user_type,
        abn,
        role
    )
    VALUES (
        NEW.id,
        NEW.raw_user_meta_data ->> 'first_name',
        NEW.raw_user_meta_data ->> 'last_name',
        NEW.raw_user_meta_data ->> 'location',
        NEW.raw_user_meta_data ->> 'user_type',
        NEW.raw_user_meta_data ->> 'abn',
        COALESCE((NEW.raw_user_meta_data ->> 'role')::app_role, 'client')
    );
    
    -- Create wallet
    INSERT INTO public.wallets (user_id, balance, currency)
    VALUES (NEW.id, 0.00, 'ZAR');
    
    -- Assign role in user_roles table
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, COALESCE((NEW.raw_user_meta_data ->> 'role')::app_role, 'client'))
    ON CONFLICT (user_id, role) DO NOTHING;
    
    RETURN NEW;
END;
$function$;