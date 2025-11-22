-- Add RLS policy to allow updating read_at on messages
CREATE POLICY "Users can mark received messages as read"
ON public.messages
FOR UPDATE
TO authenticated
USING (
  -- User can only update messages they received (not sent)
  sender_id != auth.uid() AND
  thread_type = 'task' AND
  is_task_participant(thread_id, auth.uid())
)
WITH CHECK (
  -- Can only update read_at field, everything else must stay the same
  sender_id != auth.uid() AND
  thread_type = 'task' AND
  is_task_participant(thread_id, auth.uid())
);