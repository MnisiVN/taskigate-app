-- Backfill issue_type for existing amendments based on their data
UPDATE amendments
SET issue_type = CASE
  -- If proposed_days_to_inspect is set and no refund/changes, it's an inspection extension
  WHEN proposed_days_to_inspect IS NOT NULL 
       AND proposed_days_to_inspect > 0 
       AND (proposed_refund IS NULL OR proposed_refund = 0)
       AND (proposed_changes IS NULL OR proposed_changes = '')
  THEN 'extend_inspection'
  
  -- If there are proposed changes or days to deliver, it's a rework request
  WHEN (proposed_changes IS NOT NULL AND proposed_changes != '')
       OR (proposed_days_to_deliver IS NOT NULL AND proposed_days_to_deliver > 0)
  THEN 'rework'
  
  -- Default to discount for anything else (proposed_refund or generic)
  ELSE 'discount'
END
WHERE issue_type IS NULL;