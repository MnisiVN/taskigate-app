-- Fix infinite recursion in RLS between tasks and bids by removing cross-referencing policy
-- This policy causes recursion: tasks policy references bids, and bids policy references tasks
-- Dropping the tasks-side policy resolves 500 errors when selecting tasks

DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'tasks'
      AND policyname = 'Taskers can view tasks they bid on'
  ) THEN
    DROP POLICY "Taskers can view tasks they bid on" ON public.tasks;
  END IF;
END $$;

-- Note: Remaining tasks policies:
--  - "Anyone can view open tasks"
--  - "Clients can create tasks"
--  - "Clients can update own tasks"
--  - "Users can view their own tasks"
-- These are sufficient for Browse (open tasks) and My Tasks (owner view).

-- Optional future improvement (non-blocking):
-- If you need taskers to view non-open tasks they bid on, reintroduce a policy using a SECURITY DEFINER helper
-- function that checks bid existence without creating cross-table recursion.