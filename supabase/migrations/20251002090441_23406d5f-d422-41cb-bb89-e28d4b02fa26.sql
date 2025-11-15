-- Delete existing sample data to avoid conflicts
DELETE FROM public.service_price_hints;
DELETE FROM public.service_subcategories;
DELETE FROM public.service_categories;

-- Insert ALL main service categories
INSERT INTO public.service_categories (id, slug, name, icon, sort_order, is_active) VALUES
(100, 'handyman-home', 'Handyman & Home Maintenance', 'Hammer', 100, true),
(200, 'plumbing-water', 'Plumbing & Water (RSA)', 'Droplet', 200, true),
(300, 'electrical-lighting', 'Electrical & Lighting (RSA)', 'Zap', 300, true),
(400, 'solar-backup-power', 'Solar, Backup Power & Inverters (RSA)', 'Sun', 400, true),
(500, 'gas-appliances', 'Gas & Appliances (RSA)', 'Flame', 500, true),
(600, 'security-fencing-access', 'Security, Fencing & Access', 'Shield', 600, true),
(700, 'painting-roofing-waterproofing', 'Painting, Waterproofing & Roofing', 'Paintbrush', 700, true),
(800, 'carpentry-joinery-cabinetry', 'Carpentry, Joinery & Cabinetry', 'Hammer', 800, true),
(900, 'tiling-flooring-paving', 'Tiling, Flooring & Paving', 'Grid', 900, true),
(1000, 'gardening-landscaping-outdoor', 'Gardening, Landscaping & Outdoor', 'Leaf', 1000, true),
(1100, 'cleaning-housekeeping', 'Cleaning & Housekeeping', 'Sparkles', 1100, true),
(1200, 'moving-removal-delivery', 'Moving, Removal & Delivery', 'Truck', 1200, true),
(1300, 'auto-mobile-services', 'Auto Services (Mobile)', 'Wrench', 1300, true),
(1400, 'it-devices-smart-home', 'IT, Devices & Smart Home', 'Zap', 1400, true),
(1500, 'business-admin-bookkeeping', 'Business, Admin & Bookkeeping', 'Briefcase', 1500, true),
(1600, 'web-design-marketing', 'Web, Design & Marketing', 'Package', 1600, true),
(1700, 'events-hospitality', 'Events & Hospitality', 'Calendar', 1700, true),
(1800, 'lessons-coaching', 'Lessons & Coaching', 'BookOpen', 1800, true),
(1900, 'specialist-repairs-maintenance', 'Repairs & Maintenance (Specialist)', 'Wrench', 1900, true),
(2000, 'compliance-certificates', 'Compliance Certificates (RSA)', 'Shield', 2000, true)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  icon = EXCLUDED.icon,
  sort_order = EXCLUDED.sort_order;