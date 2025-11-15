-- Drop existing bid visibility policies
DROP POLICY IF EXISTS "Task participants can view bids" ON public.bids;
DROP POLICY IF EXISTS "Taskers can update own bids" ON public.bids;

-- Create new blind bidding policies
-- Task owners can see all bids on their tasks
CREATE POLICY "Task owners can view all bids on their tasks"
ON public.bids
FOR SELECT
USING (
  auth.uid() = (SELECT client_id FROM tasks WHERE id = bids.task_id)
);

-- Taskers can only see their own bids
CREATE POLICY "Taskers can view own bids"
ON public.bids
FOR SELECT
USING (auth.uid() = tasker_id);

-- Taskers can only update their own bids (keep existing functionality)
CREATE POLICY "Taskers can update own bids"
ON public.bids
FOR UPDATE
USING (auth.uid() = tasker_id);

-- Admins can still view all bids (keep existing)
-- (Already covered by "Admins can view all bids" policy)

-- Create a function to get bid count for a task (public, no RLS needed)
CREATE OR REPLACE FUNCTION public.get_task_bid_count(task_uuid uuid)
RETURNS bigint
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COUNT(*)
  FROM public.bids
  WHERE task_id = task_uuid;
$$;