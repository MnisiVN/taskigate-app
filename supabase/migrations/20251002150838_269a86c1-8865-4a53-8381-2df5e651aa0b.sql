-- Update the handle_new_user function to include new fields
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public 
AS $$
BEGIN
    -- Create profile with new fields
    INSERT INTO public.profiles (
        user_id, 
        first_name, 
        last_name,
        location,
        user_type,
        abn
    )
    VALUES (
        NEW.id,
        NEW.raw_user_meta_data ->> 'first_name',
        NEW.raw_user_meta_data ->> 'last_name',
        NEW.raw_user_meta_data ->> 'location',
        NEW.raw_user_meta_data ->> 'user_type',
        NEW.raw_user_meta_data ->> 'abn'
    );
    
    -- Create wallet
    INSERT INTO public.wallets (user_id, balance, currency)
    VALUES (NEW.id, 0.00, 'ZAR');
    
    -- Assign default role
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, COALESCE((NEW.raw_user_meta_data ->> 'role')::app_role, 'client'));
    
    RETURN NEW;
END;
$$;