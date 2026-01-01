-- Function to recalculate a user's rating from all their reviews
CREATE OR REPLACE FUNCTION public.recalculate_user_rating(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_avg_rating NUMERIC;
  v_total_reviews INTEGER;
BEGIN
  -- Calculate average rating and count from all reviews where this user is the ratee
  SELECT 
    COALESCE(ROUND(AVG(rating)::numeric, 2), 0),
    COUNT(*)::INTEGER
  INTO v_avg_rating, v_total_reviews
  FROM reviews
  WHERE ratee_id = p_user_id;
  
  -- Update the profile with the new rating and total_reviews
  UPDATE profiles
  SET 
    rating = v_avg_rating,
    total_reviews = v_total_reviews,
    updated_at = now()
  WHERE user_id = p_user_id;
END;
$$;

-- Trigger function that calls recalculate on review insert/update/delete
CREATE OR REPLACE FUNCTION public.trigger_recalculate_rating()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- On INSERT or UPDATE, recalculate for the new ratee
  IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN
    PERFORM recalculate_user_rating(NEW.ratee_id);
    
    -- If UPDATE changed the ratee, also recalculate old ratee
    IF TG_OP = 'UPDATE' AND OLD.ratee_id IS DISTINCT FROM NEW.ratee_id THEN
      PERFORM recalculate_user_rating(OLD.ratee_id);
    END IF;
    
    RETURN NEW;
  END IF;
  
  -- On DELETE, recalculate for the old ratee
  IF TG_OP = 'DELETE' THEN
    PERFORM recalculate_user_rating(OLD.ratee_id);
    RETURN OLD;
  END IF;
  
  RETURN NULL;
END;
$$;

-- Create the trigger on reviews table
DROP TRIGGER IF EXISTS on_review_change ON reviews;
CREATE TRIGGER on_review_change
  AFTER INSERT OR UPDATE OR DELETE ON reviews
  FOR EACH ROW
  EXECUTE FUNCTION trigger_recalculate_rating();

-- Recalculate ratings for ALL existing users who have received reviews
UPDATE profiles p
SET 
  rating = COALESCE(r.avg_rating, 0),
  total_reviews = COALESCE(r.review_count, 0),
  updated_at = now()
FROM (
  SELECT 
    ratee_id,
    ROUND(AVG(rating)::numeric, 2) as avg_rating,
    COUNT(*)::INTEGER as review_count
  FROM reviews
  GROUP BY ratee_id
) r
WHERE p.user_id = r.ratee_id;