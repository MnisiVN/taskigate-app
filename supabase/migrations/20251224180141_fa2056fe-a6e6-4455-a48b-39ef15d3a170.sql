-- Drop and recreate get_top_earners_this_week to count reviews from reviews table
DROP FUNCTION IF EXISTS public.get_top_earners_this_week(integer);

CREATE FUNCTION public.get_top_earners_this_week(limit_count integer DEFAULT 5)
 RETURNS TABLE(user_id uuid, first_name text, last_name text, avatar_url text, total_earned numeric, completed_tasks bigint, rating numeric, total_reviews bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT 
    w.user_id,
    p.first_name,
    p.last_name,
    p.avatar_url,
    COALESCE(SUM(wl.amount), 0) as total_earned,
    COUNT(DISTINCT wl.ref_id) as completed_tasks,
    p.rating,
    (SELECT COUNT(*) FROM reviews r WHERE r.ratee_id = w.user_id) as total_reviews
  FROM wallets w
  JOIN profiles p ON p.user_id = w.user_id
  LEFT JOIN wallet_ledger wl ON wl.wallet_id = w.id 
    AND wl.type = 'release'
    AND wl.created_at >= date_trunc('week', now())
  WHERE p.role = 'tasker'
  GROUP BY w.user_id, p.first_name, p.last_name, p.avatar_url, p.rating
  HAVING COALESCE(SUM(wl.amount), 0) > 0
  ORDER BY total_earned DESC
  LIMIT limit_count;
$function$;