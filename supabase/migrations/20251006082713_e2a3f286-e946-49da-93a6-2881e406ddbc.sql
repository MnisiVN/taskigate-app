-- Fix task status that was incorrectly set to 'funded'
-- Task should remain 'assigned' when escrow is funded
UPDATE tasks 
SET status = 'assigned'
WHERE id = 'e353bf0a-7b4d-4c14-a053-a62733d621d7' 
  AND status = 'funded';