-- Fix the stuck amendment that should be 'resolved'
UPDATE amendments 
SET status = 'resolved'
WHERE id = '94ad4379-6f6a-4afc-acb7-00a01743c13e' 
  AND marketplace_decided_at IS NOT NULL 
  AND status = 'escalated';