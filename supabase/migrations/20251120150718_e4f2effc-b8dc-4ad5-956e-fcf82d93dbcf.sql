-- Insert price hints for missing subcategories using exact slugs from database

-- CALLOUT-BASED SERVICES
INSERT INTO service_price_hints (subcategory_slug, basis, currency, labour_only, callout_min, callout_max)
VALUES 
  ('alarm-systems', 'callout', 'ZAR', true, 350, 650),
  ('cctv-installation-repair', 'callout', 'ZAR', false, 450, 800),
  ('damp-proofing', 'callout', 'ZAR', false, 500, 900),
  ('fridge-freezer-repair', 'callout', 'ZAR', true, 400, 750),
  ('garage-door-motor', 'callout', 'ZAR', false, 500, 1000),
  ('gas-geyser', 'callout', 'ZAR', false, 600, 1200),
  ('gas-hob', 'callout', 'ZAR', false, 400, 900),
  ('gate-automation-repairs', 'callout', 'ZAR', false, 500, 1000),
  ('leak-detection-repair', 'callout', 'ZAR', true, 450, 850),
  ('small-appliance-repair', 'callout', 'ZAR', true, 300, 600),
  ('stove-oven-repair', 'callout', 'ZAR', true, 350, 700),
  ('washing-machine-repair', 'callout', 'ZAR', true, 400, 750),
  ('water-pump-repairs', 'callout', 'ZAR', false, 500, 900)
ON CONFLICT (subcategory_slug) DO NOTHING;

-- HOURLY-ONLY SERVICES
INSERT INTO service_price_hints (subcategory_slug, basis, currency, labour_only, hourly_min, hourly_max)
VALUES 
  ('accounting-tax-prep', 'hourly', 'ZAR', true, 350, 800),
  ('bartending', 'hourly', 'ZAR', true, 200, 500),
  ('bookkeeping', 'hourly', 'ZAR', true, 250, 600),
  ('catering', 'hourly', 'ZAR', false, 300, 700),
  ('data-entry-transcription', 'hourly', 'ZAR', true, 150, 350),
  ('deep-cleaning', 'hourly', 'ZAR', true, 200, 450),
  ('dj-sound', 'hourly', 'ZAR', false, 500, 1500),
  ('photography', 'hourly', 'ZAR', false, 600, 2000),
  ('standard-house-cleaning', 'hourly', 'ZAR', true, 150, 300),
  ('videography', 'hourly', 'ZAR', false, 700, 2500),
  ('virtual-assistant', 'hourly', 'ZAR', true, 150, 400),
  ('garden-maintenance', 'hourly', 'ZAR', true, 250, 500),
  ('lawn-mowing', 'hourly', 'ZAR', true, 200, 400)
ON CONFLICT (subcategory_slug) DO NOTHING;

-- FIXED-ONLY SERVICES
INSERT INTO service_price_hints (subcategory_slug, basis, currency, labour_only, fixed_min, fixed_max)
VALUES 
  ('access-control', 'fixed', 'ZAR', false, 2000, 8000),
  ('audio-visual-setup', 'fixed', 'ZAR', false, 1500, 6000),
  ('battery-jump-starts', 'fixed', 'ZAR', true, 250, 500),
  ('car-wash-detailing', 'fixed', 'ZAR', true, 300, 1500),
  ('minor-car-servicing', 'fixed', 'ZAR', false, 1500, 4000),
  ('tyre-replacement-repairs', 'fixed', 'ZAR', false, 500, 2000),
  ('tv-wall-mounting', 'fixed', 'ZAR', true, 400, 800),
  ('window-cleaning', 'fixed', 'ZAR', true, 500, 2000),
  ('door-repairs-hardware', 'fixed', 'ZAR', true, 400, 1200),
  ('window-repairs-hardware', 'fixed', 'ZAR', true, 400, 1200),
  ('db-board-upgrades', 'fixed', 'ZAR', false, 2000, 8000),
  ('light-fitting-installation', 'fixed', 'ZAR', true, 300, 800),
  ('new-circuit-installation', 'fixed', 'ZAR', false, 1500, 5000),
  ('switch-socket-installation', 'fixed', 'ZAR', true, 200, 600),
  ('inverter-installation', 'fixed', 'ZAR', false, 8000, 25000),
  ('solar-panel-installation', 'fixed', 'ZAR', false, 50000, 150000),
  ('solar-maintenance', 'fixed', 'ZAR', true, 1000, 3000),
  ('ups-installation', 'fixed', 'ZAR', false, 5000, 15000),
  ('smart-home', 'fixed', 'ZAR', false, 3000, 12000)
ON CONFLICT (subcategory_slug) DO NOTHING;

-- PER-UNIT SERVICES
INSERT INTO service_price_hints (subcategory_slug, basis, currency, labour_only, per_unit_min, per_unit_max, unit_type)
VALUES 
  ('carpet-upholstery-cleaning', 'per_unit', 'ZAR', true, 80, 200, 'm2'),
  ('floor-tiling', 'per_unit', 'ZAR', true, 200, 450, 'm2'),
  ('gutters', 'per_unit', 'ZAR', true, 80, 150, 'meter'),
  ('hedge-trimming-pruning', 'per_unit', 'ZAR', true, 100, 250, 'meter'),
  ('laminate-flooring', 'per_unit', 'ZAR', false, 250, 500, 'm2'),
  ('outdoor-decking', 'per_unit', 'ZAR', false, 400, 800, 'm2'),
  ('skirting-architraves', 'per_unit', 'ZAR', true, 50, 120, 'meter'),
  ('vinyl-flooring', 'per_unit', 'ZAR', false, 200, 400, 'm2'),
  ('wall-tiling', 'per_unit', 'ZAR', true, 250, 500, 'm2'),
  ('wooden-flooring', 'per_unit', 'ZAR', false, 350, 700, 'm2'),
  ('exterior-painting', 'per_unit', 'ZAR', true, 40, 100, 'm2'),
  ('interior-painting', 'per_unit', 'ZAR', true, 35, 85, 'm2'),
  ('waterproofing', 'per_unit', 'ZAR', false, 150, 350, 'm2'),
  ('irrigation-systems', 'per_unit', 'ZAR', false, 200, 500, 'm2')
ON CONFLICT (subcategory_slug) DO NOTHING;

-- HOURLY + FIXED HYBRID SERVICES
INSERT INTO service_price_hints (subcategory_slug, basis, currency, labour_only, hourly_min, hourly_max, fixed_min, fixed_max)
VALUES 
  ('built-in-wardrobes', 'hybrid', 'ZAR', false, 300, 600, 3000, 15000),
  ('door-installation-repair', 'hybrid', 'ZAR', true, 250, 500, 800, 3000),
  ('home-removals', 'hybrid', 'ZAR', true, 400, 800, 2000, 10000),
  ('kitchen-bathroom-cabinets', 'hybrid', 'ZAR', false, 350, 700, 5000, 25000),
  ('mirror-picture-hanging', 'hybrid', 'ZAR', true, 200, 400, 300, 1000),
  ('office-removals', 'hybrid', 'ZAR', true, 500, 1000, 3000, 15000),
  ('shelf-installation', 'hybrid', 'ZAR', true, 200, 400, 500, 2000),
  ('shelving-storage', 'hybrid', 'ZAR', true, 250, 500, 800, 4000),
  ('bathroom-plumbing', 'hybrid', 'ZAR', true, 350, 700, 1000, 5000),
  ('general-plumbing-repairs', 'hybrid', 'ZAR', true, 350, 700, 500, 3000),
  ('kitchen-plumbing', 'hybrid', 'ZAR', true, 350, 700, 1000, 5000),
  ('tap-fixture-installation', 'hybrid', 'ZAR', true, 250, 500, 400, 1500),
  ('borehole', 'hybrid', 'ZAR', false, 500, 1000, 15000, 50000),
  ('garden-pumps', 'hybrid', 'ZAR', false, 400, 800, 2000, 8000),
  ('irrigation-repairs', 'hybrid', 'ZAR', true, 300, 600, 500, 2000),
  ('rainwater-harvesting', 'hybrid', 'ZAR', false, 500, 1000, 5000, 20000),
  ('water-pumps', 'hybrid', 'ZAR', false, 400, 800, 3000, 12000)
ON CONFLICT (subcategory_slug) DO NOTHING;