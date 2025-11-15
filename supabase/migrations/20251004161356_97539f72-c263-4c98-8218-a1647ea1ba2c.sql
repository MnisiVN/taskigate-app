-- Allow taskers to view tasks where they are the accepted bidder
CREATE POLICY "Taskers can view assigned tasks" 
ON public.tasks 
FOR SELECT 
USING (
  auth.uid() = (
    SELECT tasker_id 
    FROM public.bids 
    WHERE id = tasks.accepted_bid_id
  )
);