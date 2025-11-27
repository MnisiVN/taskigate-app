-- Fix final remaining orphaned category_slug values
-- Map the last 5 invalid slugs to valid subcategory slugs
UPDATE tasks
SET 
  category_slug = CASE category_slug
    WHEN 'admin-support' THEN 'bookkeeping-basic-accounting'
    WHEN 'alarm-installation' THEN 'alarm-systems'
    WHEN 'computer-repair' THEN 'smart-home-av'
    WHEN 'gas-appliance-installation' THEN 'gas-hob'
    WHEN 'vehicle-maintenance' THEN 'minor-car-servicing'
    ELSE category_slug
  END,
  updated_at = now()
WHERE category_slug IN (
  'admin-support', 'alarm-installation', 'computer-repair',
  'gas-appliance-installation', 'vehicle-maintenance'
);

-- Now add the foreign key constraint
ALTER TABLE tasks
ADD CONSTRAINT tasks_category_slug_fkey 
FOREIGN KEY (category_slug) 
REFERENCES service_subcategories(slug)
ON DELETE SET NULL
ON UPDATE CASCADE;