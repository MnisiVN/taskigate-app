-- Add new_message notification type
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum 
    WHERE enumlabel = 'new_message' 
    AND enumtypid = 'notification_type'::regtype
  ) THEN
    ALTER TYPE notification_type ADD VALUE 'new_message';
  END IF;
END $$;

-- Function to check if user is a task participant (client or assigned tasker)
CREATE OR REPLACE FUNCTION public.is_task_participant(task_uuid uuid, user_uuid uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.tasks t
    LEFT JOIN public.bids b ON t.accepted_bid_id = b.id
    WHERE t.id = task_uuid
      AND (t.client_id = user_uuid OR b.tasker_id = user_uuid)
  );
$$;

-- Drop existing restrictive policies on messages
DROP POLICY IF EXISTS "Thread participants can view messages" ON public.messages;
DROP POLICY IF EXISTS "Users can send messages" ON public.messages;

-- Create new policies for task messaging
CREATE POLICY "Task participants can view messages"
ON public.messages
FOR SELECT
USING (
  thread_type = 'task' AND is_task_participant(thread_id, auth.uid())
);

CREATE POLICY "Task participants can send messages"
ON public.messages
FOR INSERT
WITH CHECK (
  thread_type = 'task' 
  AND is_task_participant(thread_id, auth.uid())
  AND auth.uid() = sender_id
);

-- Function to notify message recipient
CREATE OR REPLACE FUNCTION public.notify_new_message()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_task_title TEXT;
  v_client_id UUID;
  v_tasker_id UUID;
  v_sender_name TEXT;
  v_recipient_id UUID;
BEGIN
  -- Only process task messages
  IF NEW.thread_type = 'task' THEN
    -- Get task info and participants
    SELECT 
      t.title, 
      t.client_id,
      b.tasker_id
    INTO v_task_title, v_client_id, v_tasker_id
    FROM public.tasks t
    LEFT JOIN public.bids b ON t.accepted_bid_id = b.id
    WHERE t.id = NEW.thread_id;
    
    -- Get sender name
    SELECT COALESCE(first_name || ' ' || last_name, 'Someone') 
    INTO v_sender_name
    FROM public.profiles 
    WHERE user_id = NEW.sender_id;
    
    -- Determine recipient (the other party in the conversation)
    IF NEW.sender_id = v_client_id THEN
      v_recipient_id := v_tasker_id;
    ELSE
      v_recipient_id := v_client_id;
    END IF;
    
    -- Notify recipient if they exist
    IF v_recipient_id IS NOT NULL THEN
      PERFORM create_notification(
        v_recipient_id,
        'new_message',
        'New Message',
        v_sender_name || ' sent you a message about "' || v_task_title || '"',
        NEW.thread_id,
        NULL,
        jsonb_build_object('message_id', NEW.id)
      );
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger for message notifications
DROP TRIGGER IF EXISTS notify_message_sent ON public.messages;
CREATE TRIGGER notify_message_sent
AFTER INSERT ON public.messages
FOR EACH ROW
EXECUTE FUNCTION public.notify_new_message();