-- Create strikes table for granular strike tracking
CREATE TABLE public.strikes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  task_id UUID REFERENCES public.tasks(id) ON DELETE SET NULL,
  dispute_id UUID REFERENCES public.disputes(id) ON DELETE SET NULL,
  reason TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'minor' CHECK (severity IN ('minor', 'major', 'critical')),
  issued_by UUID, -- Admin who issued the strike (null if system-generated)
  issued_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  expires_at TIMESTAMP WITH TIME ZONE, -- Null means permanent, otherwise expires
  revoked_at TIMESTAMP WITH TIME ZONE,
  revoked_by UUID,
  revoke_reason TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add index for fast lookups by user
CREATE INDEX idx_strikes_user_id ON public.strikes(user_id);
-- Simple index for revoked status (avoiding now() which is not immutable)
CREATE INDEX idx_strikes_not_revoked ON public.strikes(user_id) WHERE revoked_at IS NULL;

-- Enable RLS
ALTER TABLE public.strikes ENABLE ROW LEVEL SECURITY;

-- Users can view their own strikes
CREATE POLICY "Users can view own strikes"
ON public.strikes
FOR SELECT
USING (auth.uid() = user_id);

-- Admins can manage all strikes
CREATE POLICY "Admins can manage all strikes"
ON public.strikes
FOR ALL
USING (public.has_role(auth.uid(), 'admin'));

-- System can insert strikes (for automated strike creation)
CREATE POLICY "System can insert strikes"
ON public.strikes
FOR INSERT
WITH CHECK (true);

-- Create function to get active strike count for a user
-- Active = not revoked AND (no expiry OR expiry in future)
CREATE OR REPLACE FUNCTION public.get_active_strike_count(p_user_id UUID)
RETURNS INTEGER
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COUNT(*)::INTEGER
  FROM public.strikes
  WHERE user_id = p_user_id
    AND revoked_at IS NULL
    AND (expires_at IS NULL OR expires_at > now());
$$;

-- Create trigger to update updated_at
CREATE TRIGGER update_strikes_updated_at
  BEFORE UPDATE ON public.strikes
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to automatically issue strike when dispute is resolved against tasker
CREATE OR REPLACE FUNCTION public.auto_issue_strike_on_dispute_resolution()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_task_id UUID;
  v_tasker_id UUID;
BEGIN
  -- Only trigger when dispute is resolved
  IF NEW.status = 'resolved' AND OLD.status != 'resolved' THEN
    -- Check if resolution indicates tasker fault (contains keywords)
    IF NEW.resolution IS NOT NULL AND (
      NEW.resolution ILIKE '%tasker fault%' OR
      NEW.resolution ILIKE '%tasker at fault%' OR
      NEW.resolution ILIKE '%refund to client%' OR
      NEW.resolution ILIKE '%strike issued%'
    ) THEN
      -- Get task and tasker info
      IF NEW.context_type = 'task' THEN
        SELECT t.id, b.tasker_id
        INTO v_task_id, v_tasker_id
        FROM tasks t
        JOIN bids b ON t.accepted_bid_id = b.id
        WHERE t.id = NEW.context_id;
        
        -- Issue strike if we found the tasker
        IF v_tasker_id IS NOT NULL THEN
          INSERT INTO public.strikes (
            user_id,
            task_id,
            dispute_id,
            reason,
            severity,
            notes
          ) VALUES (
            v_tasker_id,
            v_task_id,
            NEW.id,
            'Dispute resolved against tasker: ' || COALESCE(LEFT(NEW.reason, 200), 'No reason provided'),
            'major',
            'Auto-generated from dispute resolution'
          );
          
          -- Notify tasker about the strike
          PERFORM create_notification(
            v_tasker_id,
            'task_status_changed',
            'Strike Issued',
            'A strike has been issued on your account due to a resolved dispute.',
            v_task_id,
            NULL,
            jsonb_build_object('strike', true, 'dispute_id', NEW.id)
          );
        END IF;
      END IF;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger for auto-issuing strikes
CREATE TRIGGER auto_issue_strike_on_dispute
  AFTER UPDATE ON public.disputes
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_issue_strike_on_dispute_resolution();