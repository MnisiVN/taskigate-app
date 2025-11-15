-- Fix infinite recursion in RLS policies by removing circular dependencies

-- Drop the problematic policies
DROP POLICY IF EXISTS "Taskers can view assigned tasks" ON public.tasks;
DROP POLICY IF EXISTS "Task owners can view all bids on their tasks" ON public.bids;

-- Recreate tasks policy without querying bids table
-- Instead, we'll create a security definer function to check if user is assigned tasker
CREATE OR REPLACE FUNCTION public.is_assigned_tasker(task_uuid uuid, user_uuid uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.tasks t
    JOIN public.bids b ON t.accepted_bid_id = b.id
    WHERE t.id = task_uuid
      AND b.tasker_id = user_uuid
  );
$$;

-- Recreate the tasks policy using the security definer function
CREATE POLICY "Taskers can view assigned tasks"
ON public.tasks
FOR SELECT
USING (is_assigned_tasker(id, auth.uid()));

-- Recreate bids policy without querying tasks table
-- Instead, we'll create a security definer function to check if user owns the task
CREATE OR REPLACE FUNCTION public.is_task_owner(task_uuid uuid, user_uuid uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.tasks
    WHERE id = task_uuid
      AND client_id = user_uuid
  );
$$;

-- Recreate the bids policy using the security definer function
CREATE POLICY "Task owners can view all bids on their tasks"
ON public.bids
FOR SELECT
USING (is_task_owner(task_id, auth.uid()));