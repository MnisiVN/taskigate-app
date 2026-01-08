-- Drop the current restrictive policy
DROP POLICY IF EXISTS "Authenticated users can view open tasks" ON tasks;

-- Create new policy with updated status visibility
CREATE POLICY "Authenticated users can view public tasks" ON tasks
  FOR SELECT
  TO public
  USING (
    auth.uid() IS NOT NULL 
    AND (
      -- Open tasks: respect preferred_tasker exclusive 24h window
      (
        status = 'open' 
        AND (
          preferred_tasker_id IS NULL 
          OR preferred_tasker_id = auth.uid() 
          OR created_at <= (now() - interval '24 hours')
        )
      )
      -- Other visible statuses: no restrictions
      OR status IN (
        'assigned_not_funded', 
        'assigned_funded', 
        'completed',
        'cancelled'
      )
    )
  )