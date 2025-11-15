-- Rename escrow_status enum values to snake_case
ALTER TYPE escrow_status RENAME VALUE 'pendingDeposit' TO 'pending_deposit';
ALTER TYPE escrow_status RENAME VALUE 'escrowFunded' TO 'escrow_funded';

-- Rename task_status enum values to snake_case
ALTER TYPE task_status RENAME VALUE 'inProgress' TO 'in_progress';
ALTER TYPE task_status RENAME VALUE 'completionRequested' TO 'completion_requested';
ALTER TYPE task_status RENAME VALUE 'inEscrow' TO 'in_escrow';