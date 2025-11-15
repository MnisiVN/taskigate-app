INSERT INTO public.service_price_hints (subcategory_slug, currency, basis, hourly_min, hourly_max, fixed_min, fixed_max, per_unit_min, per_unit_max, unit_type, labour_only) VALUES
('irrigation-borehole-pumps', 'ZAR', 'hourly_or_fixed', 250, 500, 1000, 6000, NULL, NULL, NULL, true),
('standard-deep-clean', 'ZAR', 'hourly_or_fixed', 120, 220, 400, 1800, NULL, NULL, NULL, true),
('carpets-upholstery-windows', 'ZAR', 'hourly_or_fixed', 150, 300, 300, 1200, 15, 25, 'm2', true),
('man-with-bakkie', 'ZAR', 'hourly_or_fixed', 250, 500, 600, 1500, 6, 12, 'km', true),
('home-office-moves', 'ZAR', 'hourly_or_fixed', 300, 700, 2000, 12000, NULL, NULL, NULL, true),
('courier-parcel-delivery', 'ZAR', 'fixed', NULL, NULL, 80, 450, 6, 12, 'km', false),
('battery-tyres-jumpstart', 'ZAR', 'fixed', NULL, NULL, 150, 500, NULL, NULL, NULL, false),
('minor-service-detailing', 'ZAR', 'hourly_or_fixed', 250, 450, 800, 1600, NULL, NULL, NULL, true),
('wifi-network-setup', 'ZAR', 'hourly_or_fixed', 250, 500, 300, 800, NULL, NULL, NULL, true),
('smart-home-av', 'ZAR', 'hourly_or_fixed', 250, 500, 500, 2500, NULL, NULL, NULL, true)
ON CONFLICT (subcategory_slug) DO NOTHING;