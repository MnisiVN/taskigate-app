INSERT INTO public.service_price_hints (subcategory_slug, currency, basis, hourly_min, hourly_max, fixed_min, fixed_max, callout_min, callout_max, per_unit_min, per_unit_max, unit_type, labour_only) VALUES
('handyman-odd-jobs', 'ZAR', 'hourly_or_fixed', 200, 350, 300, 1800, 150, 300, NULL, NULL, NULL, true),
('assembly-flatpack', 'ZAR', 'hourly_or_fixed', 200, 350, 250, 1200, NULL, NULL, NULL, NULL, NULL, true),
('mounting-hanging', 'ZAR', 'hourly_or_fixed', 250, 400, 350, 1500, NULL, NULL, NULL, NULL, NULL, true),
('doors-windows-hardware', 'ZAR', 'hourly_or_fixed', 250, 400, 300, 1500, NULL, NULL, NULL, NULL, NULL, true),
('plumbing-leaks-repairs', 'ZAR', 'hourly_or_fixed', 450, 800, 500, 3000, 350, 650, NULL, NULL, NULL, true),
('geyser-repair-replace', 'ZAR', 'hourly_or_fixed', 500, 900, 1500, 5000, 400, 800, NULL, NULL, NULL, true),
('bathroom-kitchen-plumbing', 'ZAR', 'hourly_or_fixed', 450, 800, 800, 4500, NULL, NULL, NULL, NULL, NULL, true),
('rainwater-tanks-pumps', 'ZAR', 'hourly_or_fixed', 300, 500, 1200, 5000, NULL, NULL, NULL, NULL, NULL, true),
('electrical-fault-finding', 'ZAR', 'hourly_or_fixed', 450, 900, 500, 2500, 400, 800, NULL, NULL, NULL, true),
('lighting-and-fittings', 'ZAR', 'hourly_or_fixed', 450, 800, 300, 1800, NULL, NULL, NULL, NULL, NULL, true)
ON CONFLICT (subcategory_slug) DO NOTHING;