-- Add new task statuses for the updated flow
ALTER TYPE task_status ADD VALUE IF NOT EXISTS 'awaiting_review';
ALTER TYPE task_status ADD VALUE IF NOT EXISTS 'cancelled_pending_refund';

-- Create amendments table for amendment requests
CREATE TABLE IF NOT EXISTS public.amendments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  requester_id UUID NOT NULL,
  reason_category TEXT NOT NULL,
  reason_details TEXT NOT NULL,
  proposed_changes TEXT,
  proposed_refund NUMERIC,
  deadline TIMESTAMP WITH TIME ZONE,
  status TEXT NOT NULL DEFAULT 'pending',
  tasker_response TEXT,
  responded_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on amendments
ALTER TABLE public.amendments ENABLE ROW LEVEL SECURITY;

-- RLS policies for amendments
CREATE POLICY "Task participants can view amendments"
ON public.amendments FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.tasks t
    LEFT JOIN public.bids b ON t.accepted_bid_id = b.id
    WHERE t.id = amendments.task_id
    AND (t.client_id = auth.uid() OR b.tasker_id = auth.uid())
  )
);

CREATE POLICY "Clients can create amendments"
ON public.amendments FOR INSERT
WITH CHECK (
  auth.uid() = requester_id
  AND EXISTS (
    SELECT 1 FROM public.tasks
    WHERE id = task_id AND client_id = auth.uid()
  )
);

CREATE POLICY "Task participants can update amendments"
ON public.amendments FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.tasks t
    LEFT JOIN public.bids b ON t.accepted_bid_id = b.id
    WHERE t.id = amendments.task_id
    AND (t.client_id = auth.uid() OR b.tasker_id = auth.uid())
  )
);

-- Add trigger for updated_at
CREATE TRIGGER update_amendments_updated_at
BEFORE UPDATE ON public.amendments
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Add completion evidence fields to tasks
ALTER TABLE public.tasks
ADD COLUMN IF NOT EXISTS completion_evidence JSONB DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS completion_requested_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS review_deadline TIMESTAMP WITH TIME ZONE;