-- ============================================================================
-- PART 1: Database Functions
-- ============================================================================

-- Function to check if user has a specific role
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Function to get user role
CREATE OR REPLACE FUNCTION public.get_user_role(user_uuid uuid)
RETURNS app_role
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    RETURN (SELECT role FROM public.user_roles WHERE user_id = user_uuid LIMIT 1);
END;
$$;

-- Function to check if user is task owner
CREATE OR REPLACE FUNCTION public.is_task_owner(task_uuid uuid, user_uuid uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.tasks
    WHERE id = task_uuid
      AND client_id = user_uuid
  );
$$;

-- Function to check if user is assigned tasker
CREATE OR REPLACE FUNCTION public.is_assigned_tasker(task_uuid uuid, user_uuid uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.tasks t
    JOIN public.bids b ON t.accepted_bid_id = b.id
    WHERE t.id = task_uuid
      AND b.tasker_id = user_uuid
  );
$$;

-- Function to check if user is task participant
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

-- Function to get task bid count
CREATE OR REPLACE FUNCTION public.get_task_bid_count(task_uuid uuid)
RETURNS bigint
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COUNT(*)
  FROM public.bids
  WHERE task_id = task_uuid;
$$;

-- Function to get task bids with tasker details
CREATE OR REPLACE FUNCTION public.get_task_bids(task_uuid uuid)
RETURNS TABLE(
  id uuid,
  task_id uuid,
  tasker_id uuid,
  amount numeric,
  message text,
  eta_days integer,
  status bid_status,
  created_at timestamp with time zone,
  updated_at timestamp with time zone,
  attachments text[],
  first_name text,
  last_name text,
  avatar_url text,
  rating numeric,
  total_reviews integer,
  kyc_status kyc_status
)
LANGUAGE sql
STABLE SECURITY DEFINER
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

-- Function to create notifications
CREATE OR REPLACE FUNCTION public.create_notification(
  p_user_id uuid,
  p_type notification_type,
  p_title text,
  p_message text,
  p_task_id uuid DEFAULT NULL,
  p_bid_id uuid DEFAULT NULL,
  p_metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS uuid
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

-- Function to update wallet balance
CREATE OR REPLACE FUNCTION public.update_wallet_balance(user_uuid uuid, amount_change numeric)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    UPDATE public.wallets 
    SET balance = balance + amount_change,
        updated_at = now()
    WHERE user_id = user_uuid;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Wallet not found for user %', user_uuid;
    END IF;
END;
$$;

-- Function to get or create user token
CREATE OR REPLACE FUNCTION public.get_or_create_user_token(user_uuid uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    token_ref text;
BEGIN
    SELECT tradesafe_token_id INTO token_ref
    FROM public.profiles
    WHERE user_id = user_uuid AND tradesafe_token_id IS NOT NULL;
    
    RETURN token_ref;
END;
$$;

-- Function to accept bid and create escrow atomically
CREATE OR REPLACE FUNCTION public.accept_bid_and_create_escrow(
  p_bid_id uuid,
  p_tradesafe_transaction_id text,
  p_escrow_amount numeric
)
RETURNS TABLE(
  bid_id uuid,
  task_id uuid,
  tasker_id uuid,
  client_id uuid,
  escrow_id uuid
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_task_id UUID;
  v_tasker_id UUID;
  v_client_id UUID;
  v_escrow_id UUID;
BEGIN
  SELECT b.task_id, b.tasker_id, t.client_id
  INTO v_task_id, v_tasker_id, v_client_id
  FROM bids b
  JOIN tasks t ON t.id = b.task_id
  WHERE b.id = p_bid_id;

  IF v_task_id IS NULL THEN
    RAISE EXCEPTION 'Bid not found';
  END IF;

  UPDATE bids 
  SET status = 'accepted', updated_at = now()
  WHERE id = p_bid_id;

  UPDATE bids
  SET status = 'rejected', updated_at = now()
  WHERE bids.task_id = v_task_id
    AND bids.id != p_bid_id
    AND bids.status = 'pending';

  UPDATE tasks
  SET accepted_bid_id = p_bid_id,
      status = 'assigned',
      updated_at = now()
  WHERE tasks.id = v_task_id;

  INSERT INTO escrows (
    ref_type,
    ref_id,
    payer_id,
    payee_id,
    amount,
    provider_ref,
    status
  )
  VALUES (
    'task',
    v_task_id,
    v_client_id,
    v_tasker_id,
    p_escrow_amount,
    p_tradesafe_transaction_id,
    'pending_deposit'
  )
  RETURNING id INTO v_escrow_id;

  RETURN QUERY SELECT 
    p_bid_id,
    v_task_id,
    v_tasker_id,
    v_client_id,
    v_escrow_id;
END;
$$;

-- Function to update updated_at column
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

-- ============================================================================
-- PART 2: Triggers
-- ============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (
    user_id, 
    first_name, 
    last_name,
    location,
    user_type,
    abn,
    phone,
    id_number,
    role
  )
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data ->> 'first_name',
    NEW.raw_user_meta_data ->> 'last_name',
    NEW.raw_user_meta_data ->> 'location',
    NEW.raw_user_meta_data ->> 'user_type',
    NEW.raw_user_meta_data ->> 'abn',
    NEW.raw_user_meta_data ->> 'phone',
    NEW.raw_user_meta_data ->> 'id_number',
    COALESCE((NEW.raw_user_meta_data ->> 'role')::app_role, 'client')
  );
  
  INSERT INTO public.wallets (user_id, balance, currency)
  VALUES (NEW.id, 0.00, 'ZAR');
  
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, COALESCE((NEW.raw_user_meta_data ->> 'role')::app_role, 'client'))
  ON CONFLICT (user_id, role) DO NOTHING;
  
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.notify_new_bid()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_task_title TEXT;
  v_client_id UUID;
  v_tasker_name TEXT;
BEGIN
  SELECT title, client_id INTO v_task_title, v_client_id 
  FROM public.tasks WHERE id = NEW.task_id;
  
  SELECT COALESCE(first_name || ' ' || last_name, 'A tasker') INTO v_tasker_name
  FROM public.profiles WHERE user_id = NEW.tasker_id;
  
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

DROP TRIGGER IF EXISTS on_bid_created ON bids;
CREATE TRIGGER on_bid_created
  AFTER INSERT ON bids
  FOR EACH ROW EXECUTE FUNCTION public.notify_new_bid();

CREATE OR REPLACE FUNCTION public.notify_bid_status_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_task_title TEXT;
BEGIN
  SELECT title INTO v_task_title FROM public.tasks WHERE id = NEW.task_id;
  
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

DROP TRIGGER IF EXISTS on_bid_status_changed ON bids;
CREATE TRIGGER on_bid_status_changed
  AFTER UPDATE ON bids
  FOR EACH ROW EXECUTE FUNCTION public.notify_bid_status_change();

CREATE OR REPLACE FUNCTION public.notify_task_status_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tasker_id UUID;
  v_status_text TEXT;
  v_notification_type notification_type;
BEGIN
  IF OLD.status = NEW.status THEN
    RETURN NEW;
  END IF;

  IF NEW.accepted_bid_id IS NOT NULL THEN
    SELECT tasker_id INTO v_tasker_id 
    FROM public.bids WHERE id = NEW.accepted_bid_id;
  END IF;
  
  CASE NEW.status
    WHEN 'open' THEN
      v_status_text := 'open for bids';
      v_notification_type := 'task_status_changed';
    WHEN 'assigned' THEN
      v_status_text := 'assigned';
      v_notification_type := 'task_assigned';
    WHEN 'in_progress' THEN
      v_status_text := 'in progress';
      v_notification_type := 'task_status_changed';
    WHEN 'awaiting_review' THEN
      v_status_text := 'awaiting your approval';
      v_notification_type := 'completion_requested';
    WHEN 'in_escrow' THEN
      v_status_text := 'payment in escrow';
      v_notification_type := 'task_status_changed';
    WHEN 'funded' THEN
      v_status_text := 'funded and ready to start';
      v_notification_type := 'task_status_changed';
    WHEN 'completed' THEN
      v_status_text := 'completed';
      v_notification_type := 'task_completed';
    WHEN 'cancelled' THEN
      v_status_text := 'cancelled';
      v_notification_type := 'task_status_changed';
    WHEN 'disputed' THEN
      v_status_text := 'under dispute';
      v_notification_type := 'dispute_created';
    ELSE
      v_status_text := NEW.status::TEXT;
      v_notification_type := 'task_status_changed';
  END CASE;
  
  PERFORM create_notification(
    NEW.client_id,
    v_notification_type,
    'Task Status Updated',
    'Your task "' || NEW.title || '" is now ' || v_status_text,
    NEW.id,
    NULL
  );
  
  IF v_tasker_id IS NOT NULL AND v_tasker_id != NEW.client_id THEN
    IF NEW.status = 'awaiting_review' THEN
      PERFORM create_notification(
        v_tasker_id,
        v_notification_type,
        'Completion Requested',
        'You marked "' || NEW.title || '" as complete. Awaiting client approval.',
        NEW.id,
        NULL
      );
    ELSIF NEW.status = 'completed' THEN
      PERFORM create_notification(
        v_tasker_id,
        v_notification_type,
        'Task Completed!',
        'Task "' || NEW.title || '" is now complete. Payment will be released.',
        NEW.id,
        NULL
      );
    ELSE
      PERFORM create_notification(
        v_tasker_id,
        v_notification_type,
        'Task Status Updated',
        'Task "' || NEW.title || '" is now ' || v_status_text,
        NEW.id,
        NULL
      );
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_task_status_changed ON tasks;
CREATE TRIGGER on_task_status_changed
  AFTER UPDATE ON tasks
  FOR EACH ROW EXECUTE FUNCTION public.notify_task_status_change();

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
  IF NEW.thread_type = 'task' THEN
    SELECT 
      t.title, 
      t.client_id,
      b.tasker_id
    INTO v_task_title, v_client_id, v_tasker_id
    FROM public.tasks t
    LEFT JOIN public.bids b ON t.accepted_bid_id = b.id
    WHERE t.id = NEW.thread_id;
    
    SELECT COALESCE(first_name || ' ' || last_name, 'Someone') 
    INTO v_sender_name
    FROM public.profiles 
    WHERE user_id = NEW.sender_id;
    
    IF NEW.sender_id = v_client_id THEN
      v_recipient_id := v_tasker_id;
    ELSE
      v_recipient_id := v_client_id;
    END IF;
    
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

DROP TRIGGER IF EXISTS on_message_created ON messages;
CREATE TRIGGER on_message_created
  AFTER INSERT ON messages
  FOR EACH ROW EXECUTE FUNCTION public.notify_new_message();

-- ============================================================================
-- PART 3: Storage Buckets
-- ============================================================================

INSERT INTO storage.buckets (id, name, public)
VALUES 
  ('task-attachments', 'task-attachments', true),
  ('bid-attachments', 'bid-attachments', true),
  ('kyc-documents', 'kyc-documents', false)
ON CONFLICT (id) DO NOTHING;