-- Create the trigger function for push notifications
CREATE OR REPLACE FUNCTION public.trigger_push_notification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Call the edge function to send push notification using pg_net
  PERFORM net.http_post(
    url := 'https://vqtztogfvdelxgdbeepk.supabase.co/functions/v1/trigger-push-notification',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZxdHp0b2dmdmRlbHhnZGJlZXBrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIxNTY0MjIsImV4cCI6MjA3NzczMjQyMn0.dVlPJcdaKA9qi5z5RXPZ4Hk-n7xIfDRmQ2_Y7_5LzUY"}'::jsonb,
    body := jsonb_build_object(
      'record', jsonb_build_object(
        'id', NEW.id,
        'user_id', NEW.user_id,
        'type', NEW.type,
        'title', NEW.title,
        'message', NEW.message,
        'task_id', NEW.task_id,
        'bid_id', NEW.bid_id,
        'metadata', NEW.metadata
      )
    )
  );
  
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log error but don't fail the notification insert
    RAISE WARNING 'Push notification trigger failed: %', SQLERRM;
    RETURN NEW;
END;
$$;

-- Drop existing trigger if any
DROP TRIGGER IF EXISTS on_notification_created_push ON public.notifications;

-- Create trigger on notifications table
CREATE TRIGGER on_notification_created_push
  AFTER INSERT ON public.notifications
  FOR EACH ROW
  EXECUTE FUNCTION public.trigger_push_notification();