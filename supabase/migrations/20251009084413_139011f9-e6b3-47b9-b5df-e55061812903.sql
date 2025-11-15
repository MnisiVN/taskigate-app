-- Create a security definer function to fetch bids for a task
-- This bypasses RLS and ensures consistent access to bids regardless of auth state

CREATE OR REPLACE FUNCTION public.get_task_bids(task_uuid uuid)
RETURNS TABLE (
  id uuid,
  task_id uuid,
  tasker_id uuid,
  amount numeric,
  message text,
  eta_days integer,
  status bid_status,
  created_at timestamptz,
  updated_at timestamptz,
  attachments text[],
  first_name text,
  last_name text,
  avatar_url text,
  rating numeric,
  total_reviews integer,
  kyc_status kyc_status
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    b.id,
    b.task_id,
    b.tasker_id,
    b.amount,
    b.message,
    b.eta_days,
    b.status,
    b.created_at,
    b.updated_at,
    b.attachments,
    p.first_name,
    p.last_name,
    p.avatar_url,
    p.rating,
    p.total_reviews,
    p.kyc_status
  FROM public.bids b
  LEFT JOIN public.profiles p ON p.user_id = b.tasker_id
  WHERE b.task_id = task_uuid
  ORDER BY b.created_at DESC;
$$;