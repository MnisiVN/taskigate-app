-- Fix remaining orphaned category_slug values in tasks table
-- Maps 39 additional tasks with obsolete category slugs to valid subcategory slugs

UPDATE tasks
SET 
  category_slug = CASE category_slug
    WHEN 'handyman-home' THEN 'handyman-odd-jobs'
    WHEN 'electrical-lighting' THEN 'electrical-fault-finding'
    WHEN 'painting-roofing-waterproofing' THEN 'interior-painting'
    WHEN 'moving-removal-delivery' THEN 'home-removals'
    WHEN 'business-admin-bookkeeping' THEN 'admin-support'
    WHEN 'tiling-flooring-paving' THEN 'floor-tiling'
    WHEN 'it-devices-smart-home' THEN 'computer-repair'
    WHEN 'compliance-certificates' THEN 'coc-electrical'
    WHEN 'security-fencing-access' THEN 'alarm-installation'
    WHEN 'specialist-repairs-maintenance' THEN 'handyman-odd-jobs'
    WHEN 'gardening-landscaping-outdoor' THEN 'garden-maintenance'
    WHEN 'solar-backup-power' THEN 'solar-panel-installation'
    WHEN 'auto-mobile-services' THEN 'vehicle-maintenance'
    WHEN 'gas-appliances' THEN 'gas-appliance-installation'
    ELSE category_slug
  END,
  updated_at = now()
WHERE category_slug IN (
  'handyman-home', 'electrical-lighting', 'painting-roofing-waterproofing',
  'moving-removal-delivery', 'business-admin-bookkeeping', 'tiling-flooring-paving',
  'it-devices-smart-home', 'compliance-certificates', 'security-fencing-access',
  'specialist-repairs-maintenance', 'gardening-landscaping-outdoor', 'solar-backup-power',
  'auto-mobile-services', 'gas-appliances'
);