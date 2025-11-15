-- Drop the restrictive policy and create a more open one for logged-in users
DROP POLICY IF EXISTS "Users can view profiles of task participants" ON profiles;

-- Allow authenticated users to view profiles of clients who posted tasks
-- This makes client names visible to all logged-in users viewing tasks
CREATE POLICY "Authenticated users can view client profiles"
ON profiles
FOR SELECT
USING (
  auth.uid() IS NOT NULL AND (
    -- Own profile
    auth.uid() = user_id
    -- OR any profile where the user is a client (posted a task)
    OR user_id IN (
      SELECT DISTINCT client_id FROM tasks WHERE status IN ('open', 'assigned', 'in_progress', 'awaiting_review', 'completed')
    )
    -- OR task participants (bidders and assigned taskers)
    OR (
      -- Taskers who bid on tasks owned by current user
      auth.uid() IN (
        SELECT DISTINCT t.client_id
        FROM tasks t
        JOIN bids b ON b.task_id = t.id
        WHERE b.tasker_id = user_id
      )
      -- OR clients whose tasks current user bid on
      OR auth.uid() IN (
        SELECT DISTINCT b.tasker_id
        FROM tasks t
        JOIN bids b ON b.task_id = t.id
        WHERE t.client_id = user_id
      )
      -- OR people in message threads with current user
      OR user_id IN (
        SELECT DISTINCT m.sender_id
        FROM messages m
        WHERE m.thread_type = 'task'
        AND m.thread_id IN (
          SELECT t.id FROM tasks t
          WHERE t.client_id = auth.uid()
          OR EXISTS (
            SELECT 1 FROM bids b
            WHERE b.task_id = t.id AND b.tasker_id = auth.uid()
          )
        )
      )
    )
  )
);