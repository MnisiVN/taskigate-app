-- Fix RLS policies for profiles, tasks, and messages tables to address critical security issues

-- 1. Fix profiles table: Restrict to owner-only access for sensitive data
DO $$ 
BEGIN
  -- Drop existing policy if it exists
  DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;
  
  -- Create new policy only if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'profiles' 
    AND policyname = 'Users can view own profile'
  ) THEN
    CREATE POLICY "Users can view own profile" ON public.profiles
    FOR SELECT USING (auth.uid() = user_id);
  END IF;
END $$;

-- Create a public view for safe tasker browsing (only non-sensitive fields)
CREATE OR REPLACE VIEW public.public_profiles AS
SELECT 
  user_id,
  first_name,
  last_name,
  avatar_url,
  bio,
  rating,
  total_reviews,
  kyc_status,
  location,
  created_at
FROM public.profiles
WHERE kyc_status = 'verified';

-- 2. Fix tasks table: Restrict location visibility for open tasks
DO $$
BEGIN
  DROP POLICY IF EXISTS "Anyone can view open tasks" ON public.tasks;
  
  -- Create policy that allows viewing open tasks but with restricted location data handled in application layer
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'tasks' 
    AND policyname = 'Authenticated users can view open tasks'
  ) THEN
    CREATE POLICY "Authenticated users can view open tasks" ON public.tasks
    FOR SELECT USING (
      status = 'open' AND auth.uid() IS NOT NULL
    );
  END IF;
END $$;

-- 3. Fix messages table: Restrict to participants only
DO $$
BEGIN
  DROP POLICY IF EXISTS "Participants and open-task viewers can view messages" ON public.messages;
  
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'messages' 
    AND policyname = 'Task participants can view messages'
  ) THEN
    CREATE POLICY "Task participants can view messages" ON public.messages
    FOR SELECT USING (
      thread_type = 'task'
      AND is_task_participant(thread_id, auth.uid())
    );
  END IF;
END $$;