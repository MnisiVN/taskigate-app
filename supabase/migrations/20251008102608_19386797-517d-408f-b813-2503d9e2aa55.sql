-- Add id_number field to profiles table for RSA ID or passport number
ALTER TABLE public.profiles 
ADD COLUMN id_number text;

-- Update the handle_new_user function to include id_number
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public 
AS $$
BEGIN
  INSERT INTO public.profiles (
    user_id, 
    first_name, 
    last_name,
    location,
    user_type,
    abn,
    phone,
    id_number,
    role
  )
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data ->> 'first_name',
    NEW.raw_user_meta_data ->> 'last_name',
    NEW.raw_user_meta_data ->> 'location',
    NEW.raw_user_meta_data ->> 'user_type',
    NEW.raw_user_meta_data ->> 'abn',
    NEW.raw_user_meta_data ->> 'phone',
    NEW.raw_user_meta_data ->> 'id_number',
    COALESCE((NEW.raw_user_meta_data ->> 'role')::app_role, 'client')
  );
  
  INSERT INTO public.wallets (user_id, balance, currency)
  VALUES (NEW.id, 0.00, 'ZAR');
  
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, COALESCE((NEW.raw_user_meta_data ->> 'role')::app_role, 'client'))
  ON CONFLICT (user_id, role) DO NOTHING;
  
  RETURN NEW;
END;
$$;