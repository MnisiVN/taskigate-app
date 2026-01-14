-- Add a batch RPC for bid counts to support Discover filters for all roles
-- SECURITY: This is SECURITY DEFINER but returns only aggregate counts (no PII)

CREATE OR REPLACE FUNCTION public.get_task_bid_counts(task_uuids uuid[])
RETURNS TABLE (task_id uuid, bid_count bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT b.task_id, COUNT(*)::bigint AS bid_count
  FROM public.bids b
  WHERE b.task_id = ANY(task_uuids)
  GROUP BY b.task_id;
$$;