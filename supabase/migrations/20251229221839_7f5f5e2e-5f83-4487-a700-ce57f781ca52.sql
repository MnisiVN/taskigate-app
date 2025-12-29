-- Add new columns to amendments table for issue workflow
ALTER TABLE amendments 
  ADD COLUMN IF NOT EXISTS issue_type TEXT CHECK (issue_type IN ('discount', 'rework', 'extend_inspection')),
  ADD COLUMN IF NOT EXISTS proposed_days_to_deliver INTEGER,
  ADD COLUMN IF NOT EXISTS proposed_days_to_inspect INTEGER,
  ADD COLUMN IF NOT EXISTS escalated_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS escalated_reason TEXT,
  ADD COLUMN IF NOT EXISTS marketplace_decision TEXT,
  ADD COLUMN IF NOT EXISTS marketplace_decided_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS marketplace_decided_by UUID,
  ADD COLUMN IF NOT EXISTS tradesafe_amendment_id TEXT,
  ADD COLUMN IF NOT EXISTS revision_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS parent_amendment_id UUID REFERENCES amendments(id);

-- Add 'escalated' to task_status enum if not exists
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_enum WHERE enumlabel = 'escalated' AND enumtypid = 'task_status'::regtype) THEN
    ALTER TYPE task_status ADD VALUE 'escalated';
  END IF;
END
$$;

-- Create index for efficient querying of escalated tasks
CREATE INDEX IF NOT EXISTS idx_amendments_escalated ON amendments(escalated_at) WHERE escalated_at IS NOT NULL;

-- Create index for parent amendments (revision chain)
CREATE INDEX IF NOT EXISTS idx_amendments_parent ON amendments(parent_amendment_id) WHERE parent_amendment_id IS NOT NULL;