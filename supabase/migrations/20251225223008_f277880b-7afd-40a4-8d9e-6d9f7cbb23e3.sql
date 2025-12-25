-- Fix 1: Update message-attachments storage policy to require user_id in path
-- Drop old permissive policy
DROP POLICY IF EXISTS "Authenticated users can upload message attachments" ON storage.objects;

-- Create new restrictive policy requiring user_id in folder path
CREATE POLICY "Users can upload message attachments to own folder"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'message-attachments' AND 
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Fix 2: Add role verification to bids INSERT policy
-- Drop old policy
DROP POLICY IF EXISTS "Taskers can create bids" ON public.bids;

-- Create new policy with role check
CREATE POLICY "Taskers can create bids" 
ON public.bids FOR INSERT 
WITH CHECK (
  auth.uid() = tasker_id 
  AND NOT is_user_suspended(auth.uid())
  AND get_user_role(auth.uid()) IN ('tasker', 'admin')
);

-- Fix 3: Add CHECK constraints for input length validation as database safety net
-- Task title: max 200 characters
ALTER TABLE public.tasks 
  ADD CONSTRAINT chk_tasks_title_length CHECK (char_length(title) <= 200);

-- Task description: max 5000 characters  
ALTER TABLE public.tasks 
  ADD CONSTRAINT chk_tasks_description_length CHECK (char_length(description) <= 5000);

-- Bid message: max 2000 characters
ALTER TABLE public.bids 
  ADD CONSTRAINT chk_bids_message_length CHECK (message IS NULL OR char_length(message) <= 2000);

-- Review comment: max 1000 characters
ALTER TABLE public.reviews 
  ADD CONSTRAINT chk_reviews_comment_length CHECK (comment IS NULL OR char_length(comment) <= 1000);