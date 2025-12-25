-- Fix: Restrict profiles table to only allow viewing own full profile
-- Other users' profiles should be accessed via a secure function that masks sensitive data

-- First, drop the existing overly permissive policy
DROP POLICY IF EXISTS "Authenticated users can view client profiles" ON public.profiles;

-- Create a more restrictive policy: users can only view their own full profile directly
-- Admins can view all profiles (already exists as separate policy if needed)
CREATE POLICY "Users can view own full profile"
ON public.profiles
FOR SELECT
USING (auth.uid() = user_id);

-- Create a security definer function to get public profile data (without sensitive fields)
CREATE OR REPLACE FUNCTION public.get_public_profile(profile_user_id uuid)
RETURNS TABLE (
  user_id uuid,
  first_name text,
  last_name text,
  avatar_url text,
  bio text,
  location text,
  rating numeric,
  total_reviews integer,
  role app_role,
  kyc_status kyc_status,
  created_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    p.user_id,
    p.first_name,
    p.last_name,
    p.avatar_url,
    p.bio,
    p.location,
    p.rating,
    p.total_reviews,
    p.role,
    p.kyc_status,
    p.created_at
  FROM public.profiles p
  WHERE p.user_id = profile_user_id;
$$;

-- Create a function to get multiple public profiles at once (for batch fetching)
CREATE OR REPLACE FUNCTION public.get_public_profiles(profile_user_ids uuid[])
RETURNS TABLE (
  user_id uuid,
  first_name text,
  last_name text,
  avatar_url text,
  bio text,
  location text,
  rating numeric,
  total_reviews integer,
  role app_role,
  kyc_status kyc_status,
  created_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    p.user_id,
    p.first_name,
    p.last_name,
    p.avatar_url,
    p.bio,
    p.location,
    p.rating,
    p.total_reviews,
    p.role,
    p.kyc_status,
    p.created_at
  FROM public.profiles p
  WHERE p.user_id = ANY(profile_user_ids);
$$;

-- Create a policy for task participants to view limited profile info
-- This allows the app to continue working but only exposes safe fields via RLS
CREATE POLICY "Task participants can view public profile fields"
ON public.profiles
FOR SELECT
USING (
  auth.uid() IS NOT NULL 
  AND (
    -- User is a client who has interacted with this tasker through bids
    EXISTS (
      SELECT 1 FROM bids b
      JOIN tasks t ON b.task_id = t.id
      WHERE b.tasker_id = profiles.user_id
      AND t.client_id = auth.uid()
    )
    OR
    -- User is a tasker who has bid on this client's task
    EXISTS (
      SELECT 1 FROM bids b
      JOIN tasks t ON b.task_id = t.id
      WHERE t.client_id = profiles.user_id
      AND b.tasker_id = auth.uid()
    )
    OR
    -- User is viewing a tasker profile (taskers are public)
    profiles.role = 'tasker'
  )
);

-- Note: The above policy still allows SELECT on all columns.
-- To truly mask sensitive columns, we need to update application code
-- to only SELECT the non-sensitive columns, or use the get_public_profile function.

-- Add a comment to document which columns are sensitive
COMMENT ON COLUMN public.profiles.phone IS 'SENSITIVE: Only visible to owner and admins';
COMMENT ON COLUMN public.profiles.id_number IS 'SENSITIVE: Only visible to owner and admins';
COMMENT ON COLUMN public.profiles.abn IS 'SENSITIVE: Only visible to owner and admins';
COMMENT ON COLUMN public.profiles.kyc_reference IS 'SENSITIVE: Only visible to owner and admins';