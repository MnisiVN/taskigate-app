-- Move pool-maintenance subcategory from Gardening (1000) to Plumbing & Water (200)
UPDATE service_subcategories 
SET category_id = 200 
WHERE slug = 'pool-maintenance';