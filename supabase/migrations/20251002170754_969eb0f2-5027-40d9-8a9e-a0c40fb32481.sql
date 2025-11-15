-- Allow taskers to view tasks they have bid on
CREATE POLICY "Taskers can view tasks they bid on"
ON public.tasks
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 
    FROM public.bids 
    WHERE bids.task_id = tasks.id 
    AND bids.tasker_id = auth.uid()
  )
);