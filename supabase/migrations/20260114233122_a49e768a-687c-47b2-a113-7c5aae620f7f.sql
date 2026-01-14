-- Add Pool Maintenance subcategory under Gardening, Landscaping & Outdoor (category_id: 1000)
INSERT INTO service_subcategories (id, category_id, name, slug, description, search_tags, is_active)
VALUES (
  1099,
  1000,
  'Pool Maintenance & Cleaning',
  'pool-maintenance',
  'Professional pool cleaning, maintenance, and water treatment services',
  ARRAY['pool', 'swimming pool', 'pool cleaning', 'pool maintenance', 'pool service', 'pool chemicals', 'pool water', 'pool pump'],
  true
);