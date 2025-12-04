-- Function to get leaderboard with flexible time period
CREATE OR REPLACE FUNCTION public.get_leaderboard(
  time_period text DEFAULT 'week',
  limit_count integer DEFAULT 20
)
RETURNS TABLE(
  user_id uuid,
  first_name text,
  last_name text,
  avatar_url text,
  rating numeric,
  total_reviews integer,
  total_earned numeric,
  completed_tasks bigint,
  rank bigint
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  WITH earnings AS (
    SELECT 
      w.user_id,
      COALESCE(SUM(wl.amount), 0) as total_earned,
      COUNT(DISTINCT wl.ref_id) as completed_tasks
    FROM wallets w
    LEFT JOIN wallet_ledger wl ON wl.wallet_id = w.id 
      AND wl.type = 'release'
      AND (
        CASE time_period
          WHEN 'day' THEN wl.created_at >= date_trunc('day', now())
          WHEN 'week' THEN wl.created_at >= date_trunc('week', now())
          WHEN 'month' THEN wl.created_at >= date_trunc('month', now())
          WHEN 'year' THEN wl.created_at >= date_trunc('year', now())
          ELSE true -- 'all' time
        END
      )
    GROUP BY w.user_id
  )
  SELECT 
    p.user_id,
    p.first_name,
    p.last_name,
    p.avatar_url,
    p.rating,
    p.total_reviews,
    COALESCE(e.total_earned, 0) as total_earned,
    COALESCE(e.completed_tasks, 0) as completed_tasks,
    ROW_NUMBER() OVER (ORDER BY COALESCE(e.total_earned, 0) DESC) as rank
  FROM profiles p
  LEFT JOIN earnings e ON e.user_id = p.user_id
  WHERE p.role = 'tasker'
    AND COALESCE(e.total_earned, 0) > 0
  ORDER BY total_earned DESC
  LIMIT limit_count;
$$;