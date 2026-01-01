-- Add issue_raised to task_status enum
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_enum e ON t.oid = e.enumtypid
    WHERE t.typname = 'task_status' AND e.enumlabel = 'issue_raised'
  ) THEN
    ALTER TYPE public.task_status ADD VALUE 'issue_raised';
  END IF;
END $$;