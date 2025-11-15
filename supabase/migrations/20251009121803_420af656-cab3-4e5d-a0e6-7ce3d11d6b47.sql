-- Create notification type enum
CREATE TYPE notification_type AS ENUM (
  'bid_accepted',
  'bid_rejected',
  'new_bid',
  'task_assigned',
  'task_status_changed',
  'task_completed',
  'completion_requested',
  'completion_approved',
  'completion_rejected',
  'dispute_created',
  'dispute_resolved'
);

-- Create notifications table
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  type notification_type NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  read BOOLEAN DEFAULT false,
  task_id UUID REFERENCES public.tasks(id) ON DELETE CASCADE,
  bid_id UUID REFERENCES public.bids(id) ON DELETE CASCADE,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Users can only view their own notifications
CREATE POLICY "Users can view own notifications"
  ON public.notifications
  FOR SELECT
  USING (auth.uid() = user_id);

-- Users can update their own notifications (mark as read)
CREATE POLICY "Users can update own notifications"
  ON public.notifications
  FOR UPDATE
  USING (auth.uid() = user_id);

-- System can create notifications
CREATE POLICY "System can create notifications"
  ON public.notifications
  FOR INSERT
  WITH CHECK (true);

-- Create index for performance
CREATE INDEX idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX idx_notifications_read ON public.notifications(read);
CREATE INDEX idx_notifications_created_at ON public.notifications(created_at DESC);

-- Function to create notification
CREATE OR REPLACE FUNCTION public.create_notification(
  p_user_id UUID,
  p_type notification_type,
  p_title TEXT,
  p_message TEXT,
  p_task_id UUID DEFAULT NULL,
  p_bid_id UUID DEFAULT NULL,
  p_metadata JSONB DEFAULT '{}'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_notification_id UUID;
BEGIN
  INSERT INTO public.notifications (
    user_id, type, title, message, task_id, bid_id, metadata
  )
  VALUES (
    p_user_id, p_type, p_title, p_message, p_task_id, p_bid_id, p_metadata
  )
  RETURNING id INTO v_notification_id;
  
  RETURN v_notification_id;
END;
$$;

-- Trigger function for bid status changes
CREATE OR REPLACE FUNCTION public.notify_bid_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_task_title TEXT;
BEGIN
  -- Get task title
  SELECT title INTO v_task_title FROM public.tasks WHERE id = NEW.task_id;
  
  -- Notify tasker when bid is accepted
  IF NEW.status = 'accepted' AND OLD.status != 'accepted' THEN
    PERFORM create_notification(
      NEW.tasker_id,
      'bid_accepted',
      'Bid Accepted!',
      'Your bid for "' || v_task_title || '" has been accepted.',
      NEW.task_id,
      NEW.id
    );
  END IF;
  
  -- Notify tasker when bid is rejected
  IF NEW.status = 'rejected' AND OLD.status != 'rejected' THEN
    PERFORM create_notification(
      NEW.tasker_id,
      'bid_rejected',
      'Bid Rejected',
      'Your bid for "' || v_task_title || '" was not accepted.',
      NEW.task_id,
      NEW.id
    );
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_notify_bid_status
  AFTER UPDATE ON public.bids
  FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION public.notify_bid_status_change();

-- Trigger function for new bids
CREATE OR REPLACE FUNCTION public.notify_new_bid()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_task_title TEXT;
  v_client_id UUID;
  v_tasker_name TEXT;
BEGIN
  -- Get task info
  SELECT title, client_id INTO v_task_title, v_client_id 
  FROM public.tasks WHERE id = NEW.task_id;
  
  -- Get tasker name
  SELECT COALESCE(first_name || ' ' || last_name, 'A tasker') INTO v_tasker_name
  FROM public.profiles WHERE user_id = NEW.tasker_id;
  
  -- Notify client about new bid
  PERFORM create_notification(
    v_client_id,
    'new_bid',
    'New Bid Received',
    v_tasker_name || ' placed a bid on "' || v_task_title || '"',
    NEW.task_id,
    NEW.id
  );
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_notify_new_bid
  AFTER INSERT ON public.bids
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_new_bid();

-- Trigger function for task status changes
CREATE OR REPLACE FUNCTION public.notify_task_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tasker_id UUID;
  v_status_text TEXT;
BEGIN
  -- Get tasker ID if task is assigned
  IF NEW.accepted_bid_id IS NOT NULL THEN
    SELECT tasker_id INTO v_tasker_id 
    FROM public.bids WHERE id = NEW.accepted_bid_id;
  END IF;
  
  -- Map status to readable text
  v_status_text := CASE NEW.status
    WHEN 'assigned' THEN 'assigned to you'
    WHEN 'in_progress' THEN 'in progress'
    WHEN 'completed' THEN 'completed'
    WHEN 'cancelled' THEN 'cancelled'
    ELSE NEW.status::TEXT
  END;
  
  -- Notify client about status change
  PERFORM create_notification(
    NEW.client_id,
    'task_status_changed',
    'Task Status Updated',
    'Task "' || NEW.title || '" is now ' || v_status_text,
    NEW.id,
    NULL
  );
  
  -- Notify tasker if assigned
  IF v_tasker_id IS NOT NULL AND v_tasker_id != NEW.client_id THEN
    PERFORM create_notification(
      v_tasker_id,
      'task_status_changed',
      'Task Status Updated',
      'Task "' || NEW.title || '" is now ' || v_status_text,
      NEW.id,
      NULL
    );
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_notify_task_status
  AFTER UPDATE ON public.tasks
  FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION public.notify_task_status_change();