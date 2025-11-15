-- Relax SELECT policy to allow viewing messages on open tasks for all authenticated users
-- Drop existing restrictive SELECT policy
DROP POLICY IF EXISTS "Task participants can view messages" ON public.messages;

-- Create new SELECT policy allowing task participants OR anyone on open tasks
CREATE POLICY "Participants and open-task viewers can view messages"
ON public.messages
FOR SELECT
USING (
  thread_type = 'task'
  AND (
    is_task_participant(thread_id, auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.tasks
      WHERE id = thread_id AND status = 'open'
    )
  )
);
