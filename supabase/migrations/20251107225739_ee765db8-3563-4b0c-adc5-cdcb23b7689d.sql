-- Drop the overly permissive policy that allows viewing all verified taskers
DROP POLICY IF EXISTS "Authenticated users can view verified tasker profiles" ON profiles;

-- Create a more restrictive policy: users can only see profiles of people they interact with
CREATE POLICY "Users can view profiles of task participants"
ON profiles
FOR SELECT
USING (
  auth.uid() = user_id OR  -- Can view own profile
  auth.uid() IN (
    -- Can view profiles of taskers who bid on their tasks
    SELECT DISTINCT b.tasker_id 
    FROM tasks t
    JOIN bids b ON b.task_id = t.id
    WHERE t.client_id = auth.uid()
  ) OR
  auth.uid() IN (
    -- Can view profiles of clients whose tasks they bid on or are assigned to
    SELECT DISTINCT t.client_id 
    FROM tasks t
    LEFT JOIN bids b ON t.accepted_bid_id = b.id
    WHERE b.tasker_id = auth.uid() OR EXISTS (
      SELECT 1 FROM bids b2 WHERE b2.task_id = t.id AND b2.tasker_id = auth.uid()
    )
  ) OR
  user_id IN (
    -- Can view profiles of people they've messaged with
    SELECT DISTINCT m.sender_id
    FROM messages m
    WHERE m.thread_type = 'task' AND m.thread_id IN (
      SELECT t.id FROM tasks t 
      WHERE t.client_id = auth.uid() OR EXISTS (
        SELECT 1 FROM bids b WHERE b.task_id = t.id AND b.tasker_id = auth.uid()
      )
    )
  )
);