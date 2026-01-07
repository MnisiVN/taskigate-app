-- Backfill: Mark escalations as resolved when marketplace decision exists but status is still 'escalated'
UPDATE amendments 
SET 
  status = 'resolved',
  marketplace_decided_at = COALESCE(marketplace_decided_at, NOW())
WHERE status = 'escalated'
  AND marketplace_decision IS NOT NULL;