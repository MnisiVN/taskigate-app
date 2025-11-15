-- Allow task owners to update bid status
CREATE POLICY "Task owners can update bids on their tasks"
ON public.bids
FOR UPDATE
USING (
  auth.uid() = (
    SELECT client_id 
    FROM public.tasks 
    WHERE id = bids.task_id
  )
);