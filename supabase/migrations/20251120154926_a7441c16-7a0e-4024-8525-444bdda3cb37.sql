-- Fix orphaned category_slug values in tasks table
-- Maps 57 tasks with obsolete slugs to current valid subcategory slugs

UPDATE tasks
SET 
  category_slug = CASE category_slug
    WHEN 'plumbing-water' THEN 'general-plumbing-repairs'
    WHEN 'cleaning-housekeeping' THEN 'standard-house-cleaning'
    WHEN 'electrical' THEN 'electrical-fault-finding'
    WHEN 'handyman' THEN 'handyman-odd-jobs'
    WHEN 'gardening' THEN 'garden-maintenance'
    WHEN 'painting' THEN 'interior-painting'
    WHEN 'carpentry' THEN 'door-installation-repair'
    WHEN 'moving' THEN 'home-removals'
    WHEN 'plumbing' THEN 'general-plumbing-repairs'
    WHEN 'flooring' THEN 'laminate-flooring'
    WHEN 'tiling' THEN 'floor-tiling'
    WHEN 'gutter-cleaning' THEN 'gutters'
    WHEN 'landscaping' THEN 'lawn-mowing'
    WHEN 'furniture-assembly' THEN 'assembly-flatpack'
    WHEN 'kitchen' THEN 'kitchen-plumbing'
    ELSE category_slug
  END,
  updated_at = now()
WHERE category_slug IN (
  'plumbing-water', 'cleaning-housekeeping', 'electrical',
  'handyman', 'gardening', 'painting', 'carpentry',
  'moving', 'plumbing', 'flooring', 'tiling',
  'gutter-cleaning', 'landscaping', 'furniture-assembly',
  'kitchen', 'pest-control'
);