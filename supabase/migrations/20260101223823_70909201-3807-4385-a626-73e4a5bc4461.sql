-- Add RLS policy for admins to view all messages (needed for escalation review)
CREATE POLICY "Admins can view all messages"
ON public.messages
FOR SELECT
USING (get_user_role(auth.uid()) = 'admin'::app_role);

-- Add RLS policy for admins to send messages on any task (for escalation communication)
CREATE POLICY "Admins can send messages"
ON public.messages
FOR INSERT
WITH CHECK (
  get_user_role(auth.uid()) = 'admin'::app_role
  AND auth.uid() = sender_id
);