INSERT INTO public.service_price_hints (subcategory_slug, currency, basis, hourly_min, hourly_max, fixed_min, fixed_max, per_unit_min, per_unit_max, unit_type, labour_only) VALUES
('interior-exterior-paint', 'ZAR', 'hourly_or_fixed', 200, 400, 1000, 15000, 20, 45, 'm2', true),
('damp-waterproofing', 'ZAR', 'hourly_or_fixed', 250, 500, 1500, 10000, NULL, NULL, NULL, true),
('roof-repairs-coatings', 'ZAR', 'hourly_or_fixed', 300, 600, 1500, 12000, NULL, NULL, NULL, true),
('custom-cabinets-shelves', 'ZAR', 'hourly_or_fixed', 300, 600, 1500, 12000, NULL, NULL, NULL, true),
('doors-trims-decking', 'ZAR', 'hourly_or_fixed', 300, 600, 800, 10000, NULL, NULL, NULL, true),
('wall-floor-tiling', 'ZAR', 'hourly_or_fixed', 250, 500, 2000, 20000, 120, 250, 'm2', true),
('laminate-vinyl-wood', 'ZAR', 'hourly_or_fixed', 250, 500, 1500, 15000, 80, 160, 'm2', true),
('paving-driveways', 'ZAR', 'hourly_or_fixed', 250, 500, 2000, 30000, 80, 200, 'm2', true),
('lawn-garden-care', 'ZAR', 'hourly_or_fixed', 150, 300, 250, 1200, NULL, NULL, NULL, true),
('tree-felling-trimming', 'ZAR', 'hourly_or_fixed', 300, 700, 800, 15000, NULL, NULL, NULL, true)
ON CONFLICT (subcategory_slug) DO NOTHING;