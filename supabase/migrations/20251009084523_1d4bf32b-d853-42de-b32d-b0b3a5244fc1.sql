-- Revert the public viewing policy since we're now using RPC function for bid access
DROP POLICY IF EXISTS "Public can view bids on open tasks" ON public.bids;

-- The RPC function get_task_bids handles access control via SECURITY DEFINER
-- No need for special RLS policies for public viewing