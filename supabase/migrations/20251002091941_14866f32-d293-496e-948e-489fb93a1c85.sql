INSERT INTO public.service_price_hints (subcategory_slug, currency, basis, hourly_min, hourly_max, fixed_min, fixed_max, labour_only) VALUES
('virtual-assistant-data-entry', 'ZAR', 'hourly_or_fixed', 120, 250, 300, 2000, false),
('bookkeeping-basic-accounting', 'ZAR', 'hourly_or_fixed', 200, 450, 500, 3000, false),
('websites-no-code', 'ZAR', 'hourly_or_fixed', 250, 600, 800, 6000, false),
('graphic-design-content', 'ZAR', 'hourly_or_fixed', 200, 500, 500, 3000, false),
('catering-bartending', 'ZAR', 'hourly_or_fixed', 120, 250, 1500, 10000, false),
('photo-video-dj', 'ZAR', 'hourly_or_fixed', 500, 1200, 2000, 6000, false),
('tutoring-caps-ieb', 'ZAR', 'hourly', 150, 400, NULL, NULL, false),
('fitness-sport-coaching', 'ZAR', 'hourly', 200, 500, NULL, NULL, false),
('gate-garage-repair', 'ZAR', 'hourly_or_fixed', 300, 600, 600, 2500, true),
('irrigation-pumps-repair', 'ZAR', 'hourly_or_fixed', 250, 500, 600, 2500, true),
('pest-control', 'ZAR', 'fixed', NULL, NULL, 600, 2500, false),
('coc-electrical', 'ZAR', 'fixed', NULL, NULL, 1500, 5000, false),
('coc-plumbing', 'ZAR', 'fixed', NULL, NULL, 800, 2000, false),
('coc-gas', 'ZAR', 'fixed', NULL, NULL, 800, 1800, false),
('coc-electric-fence', 'ZAR', 'fixed', NULL, NULL, 900, 2500, false),
('sseg-approval', 'ZAR', 'hourly_or_fixed', 400, 700, 2000, 6000, false)
ON CONFLICT (subcategory_slug) DO NOTHING;