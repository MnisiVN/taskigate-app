-- Add unique constraint to service_price_hints
ALTER TABLE public.service_price_hints 
ADD CONSTRAINT service_price_hints_subcategory_slug_key UNIQUE (subcategory_slug);

-- Seed main service categories
INSERT INTO public.service_categories (id, slug, name, icon, sort_order, is_active) VALUES
(100, 'handyman-home', 'Handyman & Home Maintenance', 'Hammer', 100, true),
(200, 'plumbing-water', 'Plumbing & Water', 'Droplet', 200, true),
(300, 'electrical-lighting', 'Electrical & Lighting', 'Zap', 300, true),
(400, 'solar-backup-power', 'Solar & Backup Power', 'Sun', 400, true),
(500, 'gas-appliances', 'Gas & Appliances', 'Flame', 500, true),
(600, 'security-fencing-access', 'Security & Fencing', 'Shield', 600, true),
(700, 'painting-roofing-waterproofing', 'Painting & Waterproofing', 'Paintbrush', 700, true),
(800, 'carpentry-joinery-cabinetry', 'Carpentry & Cabinetry', 'Hammer', 800, true),
(900, 'tiling-flooring-paving', 'Tiling & Flooring', 'Grid', 900, true),
(1000, 'gardening-landscaping-outdoor', 'Gardening & Landscaping', 'Leaf', 1000, true),
(1100, 'cleaning-housekeeping', 'Cleaning & Housekeeping', 'Sparkles', 1100, true),
(1200, 'moving-removal-delivery', 'Moving & Delivery', 'Truck', 1200, true)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  icon = EXCLUDED.icon,
  sort_order = EXCLUDED.sort_order;

-- Seed popular subcategories
INSERT INTO public.service_subcategories (id, category_id, slug, name, description, regulated, ruleset_ref, search_tags, scoping_questions, is_active) VALUES
(101, 100, 'handyman-odd-jobs', 'Odd Jobs & Minor Repairs', 'General repairs and maintenance', false, NULL, 
 ARRAY['handyman', 'odd jobs', 'general repairs', 'fix it', 'maintenance'], 
 ARRAY['Describe the issue or task', 'Provide photos', 'Materials needed?', 'Preferred time?'], true),
 
(102, 100, 'assembly-flatpack', 'Flat-Pack Assembly', 'Furniture assembly services', false, NULL,
 ARRAY['assembly', 'flat pack', 'IKEA', 'furniture'], 
 ARRAY['Items to assemble?', 'Package opened?', 'Access/parking?'], true),

(201, 200, 'plumbing-leaks-repairs', 'Leaks & General Repairs', 'Fix taps, pipes and leaks', true, 'pirb-general',
 ARRAY['leak', 'tap', 'toilet', 'burst pipe', 'plumbing'],
 ARRAY['Location of leak?', 'Shutoff valve location?', 'Pipe material?', 'Photos?'], true),

(202, 200, 'geyser-repair-replace', 'Geyser Repair/Replacement', 'Hot water cylinder services', true, 'pirb-geyser-coc',
 ARRAY['geyser', 'hot water', 'kwikot', 'element', 'thermostat'],
 ARRAY['Geyser location?', 'Size (litres)?', 'Visible leaks?', 'Photos?'], true),

(301, 300, 'electrical-fault-finding', 'Fault Finding & Repairs', 'Electrical troubleshooting', true, 'electrical-general-coc',
 ARRAY['no power', 'tripping', 'earth leakage', 'breaker', 'electrical'],
 ARRAY['What is the symptom?', 'Which circuits affected?', 'DB board photos?', 'Recent changes?'], true),

(302, 300, 'lighting-and-fittings', 'Light Fittings & Switches', 'Lighting installation and repairs', true, 'electrical-general-coc',
 ARRAY['light install', 'downlights', 'switch', 'LED', 'ceiling fan'],
 ARRAY['New or replace?', 'Ceiling type?', 'Height/access?', 'Photos?'], true),

(401, 400, 'inverter-ups', 'Inverter/UPS Installation', 'Backup power solutions', true, 'solar-inverter-coc',
 ARRAY['inverter', 'UPS', 'backup power', 'load shedding'],
 ARRAY['Total load (W/VA)?', 'DB photos?', 'Single/three-phase?', 'Preferred brands?'], true),

(601, 600, 'electric-fencing', 'Electric Fencing', 'Electric fence installation and repairs', true, 'electric-fence-coc',
 ARRAY['electric fence', 'energizer', 'COC', 'palisade'],
 ARRAY['Perimeter length?', 'Wall type?', 'Existing fence?', 'Photos?'], true),

(701, 700, 'interior-exterior-paint', 'Interior/Exterior Painting', 'Professional painting services', false, NULL,
 ARRAY['painting', 'prep', 'primer', 'Dulux', 'Plascon'],
 ARRAY['Area m²?', 'Paint condition?', 'Colour/finish?', 'Photos?'], true),

(1001, 1000, 'lawn-garden-care', 'Lawn & Garden Care', 'Regular garden maintenance', false, NULL,
 ARRAY['mowing', 'weeding', 'hedge', 'pruning'],
 ARRAY['Garden size?', 'Waste removal?', 'Water access?', 'Photos?'], true),

(1101, 1100, 'standard-deep-clean', 'Standard/Deep Cleans', 'House and office cleaning', false, NULL,
 ARRAY['house clean', 'deep clean', 'end of lease', 'spring clean'],
 ARRAY['Bedrooms/bathrooms?', 'Pets?', 'Supplies provided?', 'Photos?'], true),

(1201, 1200, 'man-with-bakkie', 'Man with Bakkie', 'Small moves and deliveries', false, NULL,
 ARRAY['bakkie', 'delivery', 'small moves', 'transport'],
 ARRAY['Items to move?', 'Distance?', 'Stairs/access?', 'Photos?'], true)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  regulated = EXCLUDED.regulated,
  search_tags = EXCLUDED.search_tags,
  scoping_questions = EXCLUDED.scoping_questions;

-- Seed price hints
INSERT INTO public.service_price_hints (subcategory_slug, currency, basis, hourly_min, hourly_max, fixed_min, fixed_max, callout_min, callout_max, labour_only) VALUES
('handyman-odd-jobs', 'ZAR', 'hourly_or_fixed', 200, 350, 300, 1800, 150, 300, true),
('assembly-flatpack', 'ZAR', 'hourly_or_fixed', 200, 350, 250, 1200, NULL, NULL, true),
('plumbing-leaks-repairs', 'ZAR', 'hourly_or_fixed', 450, 800, 500, 3000, 350, 650, true),
('geyser-repair-replace', 'ZAR', 'hourly_or_fixed', 500, 900, 1500, 5000, 400, 800, true),
('electrical-fault-finding', 'ZAR', 'hourly_or_fixed', 450, 900, 500, 2500, 400, 800, true),
('lighting-and-fittings', 'ZAR', 'hourly_or_fixed', 450, 800, 300, 1800, NULL, NULL, true),
('inverter-ups', 'ZAR', 'hourly_or_fixed', 500, 900, 3500, 12000, NULL, NULL, true),
('electric-fencing', 'ZAR', 'hourly_or_fixed', 300, 600, 1500, 25000, NULL, NULL, true),
('interior-exterior-paint', 'ZAR', 'hourly_or_fixed', 200, 400, 1000, 15000, NULL, NULL, true),
('lawn-garden-care', 'ZAR', 'hourly_or_fixed', 150, 300, 250, 1200, NULL, NULL, true),
('standard-deep-clean', 'ZAR', 'hourly_or_fixed', 120, 220, 400, 1800, NULL, NULL, true),
('man-with-bakkie', 'ZAR', 'hourly_or_fixed', 250, 500, 600, 1500, NULL, NULL, true)
ON CONFLICT (subcategory_slug) DO UPDATE SET
  hourly_min = EXCLUDED.hourly_min,
  hourly_max = EXCLUDED.hourly_max,
  fixed_min = EXCLUDED.fixed_min,
  fixed_max = EXCLUDED.fixed_max;