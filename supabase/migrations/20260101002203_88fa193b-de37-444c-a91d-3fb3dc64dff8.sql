-- Phase 1: Add new enum values

-- 1.1 Add new task_status enum values
ALTER TYPE task_status ADD VALUE IF NOT EXISTS 'assigned_not_funded';
ALTER TYPE task_status ADD VALUE IF NOT EXISTS 'assigned_funded';

-- 1.2 Add new escrow_status enum value
ALTER TYPE escrow_status ADD VALUE IF NOT EXISTS 'in_progress';

-- Note: Data migration will be done in a separate transaction after enum values are committed
-- This is because PostgreSQL requires enum values to be committed before they can be used