-- Drop the existing restrictive INSERT policy
DROP POLICY IF EXISTS "Task participants can send messages" ON messages;

-- Create new INSERT policy that allows:
-- 1. Task clients to send messages on their tasks
-- 2. Accepted taskers to send messages on assigned tasks  
-- 3. ANY authenticated user to ask questions on OPEN tasks
CREATE POLICY "Users can send messages on tasks"
ON messages
FOR INSERT
WITH CHECK (
  thread_type = 'task'
  AND auth.uid() = sender_id
  AND (
    -- Task client can always send messages on their tasks
    auth.uid() IN (
      SELECT client_id FROM tasks WHERE id = thread_id
    )
    OR
    -- Accepted tasker can send messages
    auth.uid() IN (
      SELECT b.tasker_id 
      FROM tasks t
      JOIN bids b ON t.accepted_bid_id = b.id
      WHERE t.id = thread_id
    )
    OR
    -- Anyone can ask questions on open tasks
    EXISTS (
      SELECT 1 FROM tasks 
      WHERE id = thread_id 
      AND status = 'open'
    )
  )
);