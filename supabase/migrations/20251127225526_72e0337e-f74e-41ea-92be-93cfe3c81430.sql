-- Add more diverse task templates
INSERT INTO public.task_templates (slug, title, icon_name, subcategory_slug, description, min_budget, max_budget, sort_order) VALUES
-- Home Maintenance & Installation
('tv-mounting', 'TV Wall Mounting', 'Wifi', 'tv-wall-mounting', 'I need professional TV wall mounting services. This includes secure bracket installation, cable management, and ensuring proper viewing angle.', 300, 800, 13),
('cctv-installation', 'CCTV Security System', 'Camera', 'cctv-installation-repair', 'I need CCTV camera installation for home or business security. This includes camera setup, wiring, and connection to monitoring system.', 2000, 8000, 14),
('geyser-installation', 'Geyser Installation & Repair', 'Flame', 'geyser-repair-replace', 'I need geyser installation or repair services. This includes replacement, leak repairs, thermostat checks, and maintenance.', 800, 3500, 15),
('roof-repairs', 'Roof Repairs & Maintenance', 'Shield', 'roof-repairs-coatings', 'I need roof repair services including leak fixes, tile replacement, waterproofing, and general roof maintenance.', 1000, 5000, 16),

-- Tiling & Flooring
('floor-tiling', 'Floor Tiling Installation', 'Grid', 'floor-tiling', 'I need professional floor tiling services for kitchen, bathroom, or other areas. This includes tile laying, grouting, and finishing.', 800, 4000, 17),
('paving', 'Paving & Driveway Work', 'Grid', 'paving-driveways', 'I need paving services for driveways, walkways, or patios. This includes surface preparation, paving stone installation, and finishing.', 3000, 15000, 18),
('laminate-flooring', 'Laminate Flooring Installation', 'Grid', 'laminate-flooring', 'I need laminate flooring installation for residential or commercial spaces. This includes underlay, fitting, and finishing touches.', 1500, 6000, 19),

-- Garden & Outdoor
('tree-felling', 'Tree Felling & Removal', 'Trees', 'tree-felling-trimming', 'I need tree felling, removal, or trimming services. This includes cutting, safe removal, and cleanup of branches and debris.', 800, 5000, 20),
('lawn-care', 'Lawn Mowing & Care', 'Leaf', 'lawn-mowing', 'I need regular lawn mowing and maintenance services including edging, trimming, and grass collection.', 200, 800, 21),
('irrigation', 'Irrigation System Installation', 'Droplet', 'irrigation-systems', 'I need irrigation system installation or repair for garden watering. This includes sprinkler setup, drip systems, and timer installation.', 2000, 8000, 22),
('hedge-trimming', 'Hedge Trimming & Pruning', 'Leaf', 'hedge-trimming-pruning', 'I need hedge trimming and pruning services to maintain garden aesthetics. This includes shaping, height reduction, and cleanup.', 300, 1200, 23),

-- Cleaning Services
('window-cleaning', 'Window Cleaning Service', 'Sparkles', 'window-cleaning', 'I need professional window cleaning for residential or commercial properties. This includes interior and exterior window cleaning.', 300, 1500, 24),
('carpet-cleaning', 'Carpet & Upholstery Cleaning', 'Sparkles', 'carpet-upholstery-cleaning', 'I need carpet and upholstery cleaning services. This includes deep cleaning, stain removal, and sanitization.', 500, 2000, 25),
('office-cleaning', 'Office Cleaning Service', 'Briefcase', 'standard-house-cleaning', 'I need office cleaning services including desks, floors, bathrooms, and common areas. Regular or one-time cleaning available.', 500, 2500, 26),

-- Security & Access
('alarm-system', 'Alarm System Installation', 'Shield', 'alarm-systems', 'I need alarm system installation for home or business security. This includes sensors, control panel, and monitoring setup.', 2000, 8000, 27),
('gate-automation', 'Gate Motor & Automation', 'Shield', 'gate-automation-repairs', 'I need gate motor installation or repair services. This includes automated gate setup, remote control programming, and maintenance.', 2000, 6000, 28),
('electric-fence', 'Electric Fence Installation', 'Zap', 'electric-fencing', 'I need electric fence installation or repair for property security. This includes energizer setup, wire installation, and testing.', 1500, 8000, 29),

-- Waterproofing & Protection
('waterproofing', 'Waterproofing Services', 'Droplet', 'waterproofing', 'I need waterproofing services for roofs, walls, or foundations. This includes membrane application, sealing, and damp prevention.', 2000, 10000, 30),
('damp-proofing', 'Damp Proofing Treatment', 'Droplet', 'damp-proofing', 'I need damp proofing services to treat and prevent moisture problems in walls, floors, or ceilings.', 1500, 6000, 31),
('gutter-cleaning', 'Gutter Cleaning & Repair', 'Droplet', 'gutters', 'I need gutter cleaning and maintenance services including debris removal, downpipe clearing, and leak repairs.', 400, 1500, 32),

-- Solar & Power
('solar-installation', 'Solar Panel Installation', 'Sun', 'solar-panel-installation', 'I need solar panel installation for home or business. This includes panel mounting, inverter setup, and system commissioning.', 50000, 200000, 33),
('inverter-setup', 'Inverter & Battery Backup', 'Zap', 'inverter-installation', 'I need inverter and battery backup installation for load shedding protection. This includes system sizing, installation, and testing.', 15000, 80000, 34),

-- Appliance Services
('washing-machine-repair', 'Washing Machine Repair', 'Wrench', 'washing-machine-repair', 'I need washing machine repair services including diagnostics, part replacement, and functional testing.', 300, 1500, 35),
('fridge-repair', 'Fridge & Freezer Repair', 'Wrench', 'fridge-freezer-repair', 'I need fridge or freezer repair including cooling issues, seal replacement, and thermostat repairs.', 400, 2000, 36),
('stove-repair', 'Stove & Oven Repair', 'Flame', 'stove-oven-repair', 'I need stove or oven repair services including element replacement, thermostat fixes, and gas conversions.', 350, 1800, 37),

-- Renovations
('bathroom-reno', 'Bathroom Renovation', 'Wrench', 'bathroom-plumbing', 'I need bathroom renovation services including tiling, plumbing fixtures, vanity installation, and finishing touches.', 15000, 80000, 38),
('kitchen-reno', 'Kitchen Renovation', 'Wrench', 'kitchen-plumbing', 'I need kitchen renovation including cupboards, countertops, plumbing, tiling, and appliance installation.', 20000, 150000, 39),
('deck-building', 'Deck Construction', 'Hammer', 'outdoor-decking', 'I need deck construction or repair services using wood or composite materials. This includes structural work and finishing.', 8000, 40000, 40),

-- Assembly & Installation
('furniture-assembly', 'Furniture Assembly', 'Wrench', 'assembly-flatpack', 'I need furniture assembly services for flat-pack items including beds, wardrobes, desks, and shelving units.', 200, 1000, 41),
('shelf-installation', 'Shelf & Storage Installation', 'Grid', 'shelf-installation', 'I need shelf and storage installation including wall-mounted shelves, floating shelves, and storage systems.', 300, 1500, 42),

-- Garage & Automotive
('garage-door', 'Garage Door Installation', 'Car', 'garage-door-motor', 'I need garage door installation or motor replacement including automated door systems and remote control setup.', 3000, 15000, 43),

-- Professional Services
('web-design', 'Website Design & Development', 'Globe', 'websites-no-code', 'I need website design and development services for business or personal use. This includes design, development, and launch.', 3000, 25000, 44),
('bookkeeping', 'Bookkeeping Services', 'Briefcase', 'bookkeeping', 'I need bookkeeping services for small business including financial records, expense tracking, and basic accounting.', 500, 3000, 45),
('data-entry', 'Data Entry Services', 'FileCheck', 'data-entry-transcription', 'I need data entry services including typing, database management, and document digitization.', 300, 2000, 46),

-- Events & Entertainment
('dj-services', 'DJ & Sound Services', 'Wifi', 'dj-sound', 'I need DJ and sound services for events including equipment setup, music mixing, and entertainment.', 2000, 10000, 47),
('catering', 'Event Catering Services', 'Briefcase', 'catering', 'I need catering services for events including food preparation, serving staff, and cleanup.', 3000, 20000, 48),
('videography', 'Event Videography', 'Camera', 'videography', 'I need videography services for events including filming, editing, and final video production.', 3000, 15000, 49),

-- Coaching & Training
('fitness-training', 'Personal Fitness Training', 'GraduationCap', 'fitness-sport-coaching', 'I need personal fitness training including workout plans, form correction, and motivation. Available for home or gym sessions.', 300, 1200, 50);