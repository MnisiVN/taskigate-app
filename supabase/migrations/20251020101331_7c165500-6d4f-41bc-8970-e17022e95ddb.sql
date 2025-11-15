-- Add amendment_approved status to task_status enum if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum 
    WHERE enumlabel = 'amendment_approved' 
    AND enumtypid = 'task_status'::regtype
  ) THEN
    ALTER TYPE task_status ADD VALUE 'amendment_approved';
  END IF;
END $$;