-- Add new fields to profiles table for enhanced signup
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS user_type text CHECK (user_type IN ('individual', 'business')),
ADD COLUMN IF NOT EXISTS abn text;

-- Add comment for clarity
COMMENT ON COLUMN public.profiles.user_type IS 'Whether the user is an individual or business user';
COMMENT ON COLUMN public.profiles.abn IS 'Australian Business Number (if applicable)';