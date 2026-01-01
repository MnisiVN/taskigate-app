-- Create a function to check if user is a participant in an escalation (amendment)
-- An escalation participant is: the task client, the accepted tasker, or an admin
CREATE OR REPLACE FUNCTION public.is_escalation_participant(amendment_uuid uuid, user_uuid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.amendments a
    JOIN public.tasks t ON a.task_id = t.id
    LEFT JOIN public.bids b ON t.accepted_bid_id = b.id
    WHERE a.id = amendment_uuid
      AND (
        t.client_id = user_uuid
        OR b.tasker_id = user_uuid
        OR public.has_role(user_uuid, 'admin')
      )
  );
$$;

-- Add RLS policies for escalation thread messages
-- Participants can view escalation messages
CREATE POLICY "Escalation participants can view messages"
ON public.messages
FOR SELECT
USING (
  thread_type = 'escalation' AND is_escalation_participant(thread_id, auth.uid())
);

-- Participants can send escalation messages
CREATE POLICY "Escalation participants can send messages"
ON public.messages
FOR INSERT
WITH CHECK (
  thread_type = 'escalation'
  AND auth.uid() = sender_id
  AND is_escalation_participant(thread_id, auth.uid())
);

-- Participants can mark escalation messages as read
CREATE POLICY "Escalation participants can mark messages as read"
ON public.messages
FOR UPDATE
USING (
  sender_id != auth.uid() AND
  thread_type = 'escalation' AND
  is_escalation_participant(thread_id, auth.uid())
)
WITH CHECK (
  sender_id != auth.uid() AND
  thread_type = 'escalation' AND
  is_escalation_participant(thread_id, auth.uid())
);