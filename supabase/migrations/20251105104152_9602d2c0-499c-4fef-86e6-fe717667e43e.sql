-- Fix SUPA_security_definer_view: Drop the SECURITY DEFINER view and replace with RLS policy

-- Drop the public_profiles view that uses SECURITY DEFINER
DROP VIEW IF EXISTS public.public_profiles;

-- Create an RLS policy to allow authenticated users to view public profile data of verified taskers
-- This replaces the need for a SECURITY DEFINER view
CREATE POLICY "Authenticated users can view verified tasker profiles"
ON public.profiles
FOR SELECT
USING (
  auth.uid() IS NOT NULL 
  AND kyc_status = 'verified'
);