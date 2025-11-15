-- Add new task statuses for better workflow clarity
-- Note: We can't modify existing enum values, so we'll add new ones
-- The new flow will be: open -> assigned -> funded -> inProgress -> awaitingCompletion -> completed

-- Add 'assigned' status (when bid accepted, awaiting payment)
DO $$ BEGIN
  ALTER TYPE task_status ADD VALUE IF NOT EXISTS 'assigned';
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Add 'funded' status (when payment is cleared and held in escrow)
DO $$ BEGIN
  ALTER TYPE task_status ADD VALUE IF NOT EXISTS 'funded';
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Note: 'open', 'inProgress', 'awaitingCompletion', 'completed', 'cancelled', 'disputed' already exist