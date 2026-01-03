-- Create favorite_taskers table for storing user's favorite taskers
CREATE TABLE public.favorite_taskers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  tasker_id UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, tasker_id)
);

-- Enable Row Level Security
ALTER TABLE public.favorite_taskers ENABLE ROW LEVEL SECURITY;

-- Users can view their own favorites
CREATE POLICY "Users can view own favorite taskers"
ON public.favorite_taskers
FOR SELECT
USING (auth.uid() = user_id);

-- Users can add favorites
CREATE POLICY "Users can add favorite taskers"
ON public.favorite_taskers
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can remove their own favorites
CREATE POLICY "Users can remove own favorite taskers"
ON public.favorite_taskers
FOR DELETE
USING (auth.uid() = user_id);