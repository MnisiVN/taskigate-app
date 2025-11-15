-- Rename escrow status 'funded' to 'escrowFunded'
ALTER TYPE escrow_status RENAME VALUE 'funded' TO 'escrowFunded';