-- Add tradesafe_token_id to profiles table
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS tradesafe_token_id TEXT,
ADD COLUMN IF NOT EXISTS phone TEXT;

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_profiles_tradesafe_token_id ON public.profiles(tradesafe_token_id);

-- Update the handle_new_user function to NOT create tokens (we'll do it separately)
-- Keep the existing function as-is since we'll create tokens via edge function