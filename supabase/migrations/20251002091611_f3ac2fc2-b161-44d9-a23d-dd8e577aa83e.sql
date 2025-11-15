INSERT INTO public.service_price_hints (subcategory_slug, currency, basis, hourly_min, hourly_max, fixed_min, fixed_max, callout_min, callout_max, per_unit_min, per_unit_max, unit_type, labour_only) VALUES
('new-circuits-db-work', 'ZAR', 'hourly_or_fixed', 500, 900, 1500, 8000, NULL, NULL, NULL, NULL, NULL, true),
('inverter-ups', 'ZAR', 'hourly_or_fixed', 500, 900, 3500, 12000, NULL, NULL, NULL, NULL, NULL, true),
('battery-storage', 'ZAR', 'hourly_or_fixed', 500, 900, 2500, 8000, NULL, NULL, NULL, NULL, NULL, true),
('solar-pv-array', 'ZAR', 'hourly_or_fixed', 500, 900, 4000, 15000, NULL, NULL, NULL, NULL, NULL, true),
('sseg-paperwork', 'ZAR', 'hourly_or_fixed', 400, 700, 2000, 6000, NULL, NULL, NULL, NULL, NULL, true),
('gas-hob-geyser', 'ZAR', 'hourly_or_fixed', 450, 800, 1500, 9500, NULL, NULL, NULL, NULL, NULL, true),
('appliance-install-repair', 'ZAR', 'hourly_or_fixed', 250, 450, 300, 1800, 200, 350, NULL, NULL, NULL, true),
('electric-fencing', 'ZAR', 'hourly_or_fixed', 300, 600, 1500, 25000, NULL, NULL, 120, 250, 'meter', true),
('gates-garage-motors', 'ZAR', 'hourly_or_fixed', 300, 600, 800, 4000, NULL, NULL, NULL, NULL, NULL, true),
('cctv-alarms-access', 'ZAR', 'hourly_or_fixed', 300, 600, 1500, 8000, NULL, NULL, NULL, NULL, NULL, true)
ON CONFLICT (subcategory_slug) DO NOTHING;