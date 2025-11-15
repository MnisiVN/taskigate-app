-- Allow anyone to view bids on open tasks (for transparency and competition visibility)
-- This enables viewing task details and bids via direct links without authentication

-- Drop the old policy that requires authentication for viewing all bids
DROP POLICY IF EXISTS "Anyone can view bids on open tasks" ON public.bids;

-- Create new policy: Anyone can view bids on tasks that are in "open" status
CREATE POLICY "Public can view bids on open tasks"
ON public.bids
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.tasks
    WHERE tasks.id = bids.task_id
    AND tasks.status = 'open'
  )
);

-- Keep existing policies for viewing own bids and task owner viewing
-- These will work alongside the public policy
