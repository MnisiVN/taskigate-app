-- Add missing task status for amendments so edge function can update status
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_enum e ON t.oid = e.enumtypid
    WHERE t.typname = 'task_status' AND e.enumlabel = 'amendment_requested'
  ) THEN
    ALTER TYPE public.task_status ADD VALUE 'amendment_requested';
  END IF;
END $$;