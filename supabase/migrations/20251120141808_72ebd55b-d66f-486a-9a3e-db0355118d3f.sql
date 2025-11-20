-- Subcategory Simplification Migration
-- Splits bundled subcategories into more specific, focused subcategories
-- Removes unnecessary "Service/Services" from names for cleaner display

-- PHASE 1: Create new split subcategories

-- Business, Admin & Bookkeeping (1500)
INSERT INTO service_subcategories (id, category_id, name, slug, is_active, regulated, search_tags, scoping_questions) VALUES
(15001, 1500, 'Virtual Assistant', 'virtual-assistant', true, false, ARRAY['VA', 'virtual assistant', 'admin support', 'scheduling', 'email management', 'calendar'], ARRAY['What tasks do you need help with?', 'How many hours per week?', 'Remote or hybrid?']),
(15002, 1500, 'Data Entry & Transcription', 'data-entry-transcription', true, false, ARRAY['data entry', 'transcription', 'typing', 'data capture', 'spreadsheet', 'database'], ARRAY['What type of data needs entry?', 'How many records/pages?', 'What format is the source data?']),
(15003, 1500, 'Bookkeeping', 'bookkeeping', true, false, ARRAY['bookkeeping', 'ledgers', 'accounts', 'invoicing', 'reconciliation'], ARRAY['What accounting software do you use?', 'Monthly or weekly bookkeeping?', 'How many transactions per month?']),
(15004, 1500, 'Basic Accounting & Tax Prep', 'accounting-tax-prep', true, false, ARRAY['accounting', 'tax', 'returns', 'SARS', 'financial statements'], ARRAY['Individual or business tax return?', 'What financial year?', 'Any complex deductions?']);

-- Auto Services (1300)
INSERT INTO service_subcategories (id, category_id, name, slug, is_active, regulated, search_tags, scoping_questions) VALUES
(13001, 1300, 'Battery & Jump Starts', 'battery-jump-starts', true, false, ARRAY['battery', 'jump start', 'car battery', 'dead battery', 'battery replacement'], ARRAY['What make and model is your vehicle?', 'Is battery dead or needs replacement?', 'Where is the vehicle located?']),
(13002, 1300, 'Tyre Replacement & Repairs', 'tyre-replacement-repairs', true, false, ARRAY['tyres', 'tire', 'flat tire', 'puncture', 'tyre change', 'wheel balance'], ARRAY['How many tyres need attention?', 'Flat or replacement needed?', 'Do you have a spare tyre?']),
(13003, 1300, 'Minor Car Servicing', 'minor-car-servicing', true, false, ARRAY['service', 'oil change', 'filters', 'spark plugs', 'minor service'], ARRAY['What make and model?', 'When was last service?', 'Any specific issues?']),
(13004, 1300, 'Car Wash & Detailing', 'car-wash-detailing', true, false, ARRAY['car wash', 'valet', 'detailing', 'interior clean', 'polish', 'wax'], ARRAY['What size is the vehicle?', 'Interior and exterior?', 'Any special requirements?']);

-- Cleaning & Housekeeping (1100)
INSERT INTO service_subcategories (id, category_id, name, slug, is_active, regulated, search_tags, scoping_questions) VALUES
(11001, 1100, 'Carpet & Upholstery Cleaning', 'carpet-upholstery-cleaning', true, false, ARRAY['carpet cleaning', 'upholstery', 'sofa cleaning', 'steam cleaning', 'stain removal'], ARRAY['What needs cleaning (carpet/sofa/both)?', 'What is the total area?', 'Any stubborn stains?']),
(11002, 1100, 'Window Cleaning', 'window-cleaning', true, false, ARRAY['windows', 'glass', 'window wash', 'high rise windows'], ARRAY['How many windows?', 'Single or double storey?', 'Inside and outside?']),
(11003, 1100, 'Standard House Cleaning', 'standard-house-cleaning', true, false, ARRAY['house cleaning', 'domestic cleaning', 'regular cleaning', 'maintenance cleaning'], ARRAY['How many bedrooms?', 'How often do you need cleaning?', 'Any specific areas to focus on?']),
(11004, 1100, 'Deep Cleaning', 'deep-cleaning', true, false, ARRAY['deep clean', 'spring clean', 'move out clean', 'thorough cleaning'], ARRAY['What size is the property?', 'Is it occupied or vacant?', 'Any problem areas?']);

-- Security, Fencing & Access (600)
INSERT INTO service_subcategories (id, category_id, name, slug, is_active, regulated, search_tags, scoping_questions) VALUES
(6031, 600, 'CCTV Installation & Repair', 'cctv-installation-repair', true, false, ARRAY['CCTV', 'cameras', 'surveillance', 'NVR', 'DVR', 'IP cameras'], ARRAY['How many cameras needed?', 'Indoor or outdoor?', 'New installation or repair?']),
(6032, 600, 'Alarm Systems', 'alarm-systems', true, false, ARRAY['alarm', 'security alarm', 'sensors', 'motion detector', 'panic button'], ARRAY['New installation or existing system?', 'How many zones/sensors?', 'Armed response integration needed?']),
(6033, 600, 'Access Control Systems', 'access-control', true, false, ARRAY['access control', 'RFID', 'biometric', 'intercom', 'mag lock', 'keypad'], ARRAY['What type of access control?', 'How many access points?', 'Integration with existing systems?']),
(6021, 600, 'Gate Automation & Repairs', 'gate-automation-repairs', true, false, ARRAY['gate motor', 'Centurion', 'gate remote', 'sliding gate', 'swing gate', 'gate automation'], ARRAY['New installation or repair?', 'Sliding or swing gate?', 'What brand is current motor?']),
(6022, 600, 'Garage Door & Motor', 'garage-door-motor', true, false, ARRAY['garage door', 'sectional door', 'roller door', 'ET motor', 'torsion spring', 'garage remote'], ARRAY['Roller or sectional door?', 'Motor repair or door issue?', 'What brand is the motor?']);

-- Plumbing & Water (200)
INSERT INTO service_subcategories (id, category_id, name, slug, is_active, regulated, search_tags, scoping_questions) VALUES
(2031, 200, 'Bathroom Plumbing', 'bathroom-plumbing', true, true, ARRAY['bathroom', 'shower', 'toilet', 'basin', 'vanity', 'bath', 'mixer'], ARRAY['What bathroom fixture needs work?', 'New installation or repair?', 'Do you have the fixtures?']),
(2032, 200, 'Kitchen Plumbing', 'kitchen-plumbing', true, true, ARRAY['kitchen', 'sink', 'dishwasher', 'washing machine', 'tap', 'drain'], ARRAY['What kitchen fixture needs work?', 'New installation or repair?', 'Do you have the fixtures?']),
(2011, 200, 'Leak Detection & Repair', 'leak-detection-repair', true, true, ARRAY['leak', 'burst pipe', 'drip', 'water damage', 'hidden leak'], ARRAY['Where is the leak located?', 'How bad is the leak?', 'When did it start?']),
(2012, 200, 'Tap & Fixture Installation', 'tap-fixture-installation', true, true, ARRAY['tap', 'mixer', 'faucet', 'install tap', 'replace tap'], ARRAY['What type of tap/fixture?', 'Kitchen or bathroom?', 'Do you have the new tap?']),
(2013, 200, 'General Plumbing Repairs', 'general-plumbing-repairs', true, true, ARRAY['plumbing', 'toilet cistern', 'trap', 'pipes', 'general repairs'], ARRAY['What needs repair?', 'How urgent is it?', 'Any visible damage?']),
(2041, 200, 'Rainwater Harvesting Systems', 'rainwater-harvesting', true, false, ARRAY['JoJo tank', 'rainwater tank', 'first flush', 'water storage'], ARRAY['What size tank do you need?', 'Installation or repair?', 'Do you have the tank?']),
(2042, 200, 'Water Pumps', 'water-pumps', true, false, ARRAY['pump', 'pressure pump', 'booster pump', 'water pressure'], ARRAY['New pump or repair?', 'What pressure/flow rate needed?', 'Pump location?']),
(2043, 200, 'Gutter Installation & Cleaning', 'gutters', true, false, ARRAY['gutters', 'downpipe', 'leaf guard', 'gutter cleaning', 'fascia'], ARRAY['Installation or cleaning?', 'How many meters of guttering?', 'Any damage to repair?']);

-- Gardening, Landscaping & Outdoor (1000)
INSERT INTO service_subcategories (id, category_id, name, slug, is_active, regulated, search_tags, scoping_questions) VALUES
(10031, 1000, 'Irrigation Systems', 'irrigation-systems', true, false, ARRAY['irrigation', 'sprinklers', 'drip irrigation', 'automated watering'], ARRAY['New system or repair?', 'What area needs irrigation?', 'Type of irrigation preferred?']),
(10032, 1000, 'Borehole Drilling & Maintenance', 'borehole', true, false, ARRAY['borehole', 'drilling', 'water well', 'submersible pump'], ARRAY['New borehole or maintenance?', 'Property size?', 'Water table depth known?']),
(10033, 1000, 'Garden Pumps', 'garden-pumps', true, false, ARRAY['garden pump', 'fountain pump', 'pond pump'], ARRAY['What type of pump?', 'Flow rate needed?', 'Installation or repair?']),
(10041, 1000, 'Lawn Mowing & Maintenance', 'lawn-mowing', true, false, ARRAY['lawn', 'mowing', 'grass cutting', 'lawn maintenance'], ARRAY['How large is the lawn?', 'One-time or regular service?', 'Any edging needed?']),
(10042, 1000, 'Garden Maintenance & Weeding', 'garden-maintenance', true, false, ARRAY['gardening', 'weeding', 'garden cleanup', 'maintenance'], ARRAY['How large is the garden?', 'Frequency needed?', 'Any problem areas?']),
(10043, 1000, 'Hedge Trimming & Pruning', 'hedge-trimming-pruning', true, false, ARRAY['hedge', 'trimming', 'pruning', 'topiary', 'bushes'], ARRAY['How many hedges/trees?', 'Height of hedges?', 'Removal of clippings needed?']);

-- Carpentry, Joinery & Cabinetry (800)
INSERT INTO service_subcategories (id, category_id, name, slug, is_active, regulated, search_tags, scoping_questions) VALUES
(8011, 800, 'Kitchen & Bathroom Cabinets', 'kitchen-bathroom-cabinets', true, false, ARRAY['kitchen cabinets', 'bathroom vanity', 'cupboards', 'custom cabinets'], ARRAY['Kitchen or bathroom?', 'New installation or renovation?', 'What material preferred?']),
(8012, 800, 'Built-in Wardrobes', 'built-in-wardrobes', true, false, ARRAY['BIC', 'built-in cupboards', 'wardrobes', 'closets'], ARRAY['How many wardrobes?', 'Dimensions needed?', 'What finish/material?']),
(8013, 800, 'Shelving & Storage', 'shelving-storage', true, false, ARRAY['shelves', 'floating shelves', 'storage', 'bookshelf'], ARRAY['What type of shelving?', 'Dimensions?', 'Wall-mounted or free-standing?']),
(8021, 800, 'Door Installation & Repair', 'door-installation-repair', true, false, ARRAY['door', 'door hanging', 'door frame', 'door repair'], ARRAY['New door or repair?', 'Interior or exterior?', 'Do you have the door?']),
(8022, 800, 'Skirting & Architraves', 'skirting-architraves', true, false, ARRAY['skirting', 'architrave', 'trim', 'molding'], ARRAY['How many meters needed?', 'What style/profile?', 'Painted or stained?']),
(8023, 800, 'Outdoor Decking', 'outdoor-decking', true, false, ARRAY['decking', 'deck', 'balustrade', 'timber deck'], ARRAY['What size deck?', 'Timber or composite?', 'Existing deck or new build?']);

-- Painting, Waterproofing & Roofing (700)
INSERT INTO service_subcategories (id, category_id, name, slug, is_active, regulated, search_tags, scoping_questions) VALUES
(7011, 700, 'Interior Painting', 'interior-painting', true, false, ARRAY['painting', 'interior paint', 'walls', 'ceiling', 'Dulux', 'Plascon'], ARRAY['How many rooms?', 'Wall prep needed?', 'Paint supplied or to quote?']),
(7012, 700, 'Exterior Painting', 'exterior-painting', true, false, ARRAY['exterior paint', 'house painting', 'fascia', 'weatherboard'], ARRAY['Single or double storey?', 'What material (brick/plaster/wood)?', 'Preparation work needed?']),
(7021, 700, 'Damp Proofing', 'damp-proofing', true, false, ARRAY['damp', 'rising damp', 'damp course', 'moisture'], ARRAY['Where is the damp?', 'How extensive is it?', 'Previous treatments done?']),
(7022, 700, 'Waterproofing', 'waterproofing', true, false, ARRAY['waterproofing', 'torch-on', 'membrane', 'balcony waterproofing'], ARRAY['What area needs waterproofing?', 'Roof, balcony, or basement?', 'Active leaks present?']);

-- Tiling, Flooring & Paving (900)
INSERT INTO service_subcategories (id, category_id, name, slug, is_active, regulated, search_tags, scoping_questions) VALUES
(9021, 900, 'Laminate Flooring', 'laminate-flooring', true, false, ARRAY['laminate', 'laminate floor', 'click flooring'], ARRAY['What area (sqm)?', 'Laminate supplied?', 'Underlay needed?']),
(9022, 900, 'Vinyl Flooring', 'vinyl-flooring', true, false, ARRAY['vinyl', 'LVT', 'luxury vinyl'], ARRAY['What area (sqm)?', 'Vinyl supplied?', 'Floor prep needed?']),
(9023, 900, 'Wooden Flooring', 'wooden-flooring', true, false, ARRAY['wood floor', 'engineered wood', 'timber floor', 'sanding', 'sealing'], ARRAY['New install or refinish?', 'What area (sqm)?', 'Type of wood?']),
(9011, 900, 'Wall Tiling', 'wall-tiling', true, false, ARRAY['wall tiles', 'bathroom tiles', 'kitchen backsplash', 'splashback'], ARRAY['What area (sqm)?', 'Tiles supplied?', 'Wall prep needed?']),
(9012, 900, 'Floor Tiling', 'floor-tiling', true, false, ARRAY['floor tiles', 'porcelain', 'ceramic', 'grout'], ARRAY['What area (sqm)?', 'Tiles supplied?', 'Floor prep/screed needed?']);

-- Events & Hospitality (1700)
INSERT INTO service_subcategories (id, category_id, name, slug, is_active, regulated, search_tags, scoping_questions) VALUES
(17011, 1700, 'Photography', 'photography', true, false, ARRAY['photographer', 'event photography', 'wedding', 'portraits'], ARRAY['What type of event?', 'How many hours needed?', 'Edited photos included?']),
(17012, 1700, 'Videography', 'videography', true, false, ARRAY['videographer', 'video', 'event filming', 'wedding video'], ARRAY['What type of event?', 'How many hours coverage?', 'Editing included?']),
(17013, 1700, 'DJ & Sound', 'dj-sound', true, false, ARRAY['DJ', 'music', 'sound system', 'PA system', 'entertainment'], ARRAY['What type of event?', 'How many hours?', 'Equipment provided?']),
(17021, 1700, 'Catering', 'catering', true, false, ARRAY['catering', 'food', 'buffet', 'chef', 'menu'], ARRAY['How many guests?', 'Type of cuisine?', 'Serving staff needed?']),
(17022, 1700, 'Bartending', 'bartending', true, false, ARRAY['bartender', 'bar service', 'cocktails', 'drinks'], ARRAY['How many guests?', 'How many hours?', 'Bar setup included?']);

-- Gas & Appliances (500)
INSERT INTO service_subcategories (id, category_id, name, slug, is_active, regulated, search_tags, scoping_questions) VALUES
(5011, 500, 'Gas Hob Installation & Servicing', 'gas-hob', true, true, ARRAY['gas hob', 'LPG', 'stove', 'gas connection', 'CoC'], ARRAY['New installation or service?', 'Built-in or free-standing?', 'Gas line existing?']),
(5012, 500, 'Gas Geyser Installation & Servicing', 'gas-geyser', true, true, ARRAY['gas geyser', 'instant water heater', 'LPG geyser', 'gas CoC'], ARRAY['New installation or service?', 'Indoor or outdoor?', 'Gas line existing?']),
(5021, 500, 'Washing Machine Repair', 'washing-machine-repair', true, false, ARRAY['washing machine', 'washer', 'tumble dryer', 'laundry'], ARRAY['What brand is the machine?', 'What is the problem?', 'How old is it?']),
(5022, 500, 'Stove & Oven Repair', 'stove-oven-repair', true, false, ARRAY['stove', 'oven', 'cooktop', 'range', 'element'], ARRAY['Electric or gas?', 'What is faulty?', 'What brand?']),
(5023, 500, 'Fridge & Freezer Repair', 'fridge-freezer-repair', true, false, ARRAY['fridge', 'refrigerator', 'freezer', 'cooling', 'compressor'], ARRAY['What brand and model?', 'What is the issue?', 'How old is it?']),
(5024, 500, 'Small Appliance Repair', 'small-appliance-repair', true, false, ARRAY['microwave', 'kettle', 'toaster', 'small appliances'], ARRAY['What appliance?', 'What is wrong with it?', 'Repair or replace?']);

-- Handyman & Home Maintenance (100)
INSERT INTO service_subcategories (id, category_id, name, slug, is_active, regulated, search_tags, scoping_questions) VALUES
(1041, 100, 'Door Repairs & Hardware', 'door-repairs-hardware', true, false, ARRAY['door', 'hinge', 'handle', 'lockset', 'door closer', 'planing'], ARRAY['What needs fixing?', 'Interior or exterior door?', 'Hardware supplied?']),
(1042, 100, 'Window Repairs & Hardware', 'window-repairs-hardware', true, false, ARRAY['window', 'latch', 'handle', 'window repair', 'frame'], ARRAY['What needs fixing?', 'Aluminum or wooden?', 'Hardware supplied?']),
(1051, 100, 'TV Wall Mounting', 'tv-wall-mounting', true, false, ARRAY['TV mount', 'wall mount', 'TV bracket', 'TV installation'], ARRAY['What size is the TV?', 'What type of wall?', 'Bracket supplied?']),
(1052, 100, 'Shelf Installation', 'shelf-installation', true, false, ARRAY['shelves', 'floating shelf', 'wall shelf', 'mounting'], ARRAY['How many shelves?', 'What type of wall?', 'Shelves supplied?']),
(1053, 100, 'Mirror & Picture Hanging', 'mirror-picture-hanging', true, false, ARRAY['mirror', 'picture', 'hanging', 'wall art'], ARRAY['How many items?', 'Size and weight?', 'What type of wall?']);

-- Electrical & Lighting (300)
INSERT INTO service_subcategories (id, category_id, name, slug, is_active, regulated, search_tags, scoping_questions) VALUES
(3021, 300, 'Light Fitting Installation', 'light-fitting-installation', true, true, ARRAY['lights', 'downlights', 'pendant', 'LED', 'light fixtures'], ARRAY['How many fittings?', 'Fittings supplied?', 'Ceiling type?']),
(3022, 300, 'Switch & Socket Installation', 'switch-socket-installation', true, true, ARRAY['switch', 'socket', 'plug point', 'dimmer'], ARRAY['How many switches/sockets?', 'New installation or replacement?', 'Wall type?']),
(3031, 300, 'New Circuit Installation', 'new-circuit-installation', true, true, ARRAY['new circuit', 'wiring', 'cable', 'power point'], ARRAY['What needs power?', 'Distance from DB?', 'CoC required?']),
(3032, 300, 'DB Board Upgrades & Repairs', 'db-board-upgrades', true, true, ARRAY['DB board', 'distribution board', 'circuit breaker', 'RCD', 'surge protection'], ARRAY['Upgrade or repair?', 'How many circuits?', 'CoC required?']);

-- IT, Devices & Smart Home (1400)
INSERT INTO service_subcategories (id, category_id, name, slug, is_active, regulated, search_tags, scoping_questions) VALUES
(14021, 1400, 'Smart Home Installation', 'smart-home', true, false, ARRAY['smart home', 'home automation', 'smart lights', 'Alexa', 'Google Home'], ARRAY['What devices to install?', 'Existing network?', 'Integration needed?']),
(14022, 1400, 'Audio Visual Setup', 'audio-visual-setup', true, false, ARRAY['AV', 'home theater', 'surround sound', 'projector', 'speakers'], ARRAY['What equipment?', 'Room size?', 'Wiring needed?']);

-- Solar, Backup Power & Inverters (400)
INSERT INTO service_subcategories (id, category_id, name, slug, is_active, regulated, search_tags, scoping_questions) VALUES
(4011, 400, 'Inverter Installation', 'inverter-installation', true, true, ARRAY['inverter', 'load shedding', 'backup power', 'Victron', 'Deye', 'Sunsynk'], ARRAY['What size inverter?', 'With or without battery?', 'Installation location?']),
(4012, 400, 'UPS Installation & Setup', 'ups-installation', true, false, ARRAY['UPS', 'uninterruptible power', 'battery backup'], ARRAY['What equipment to protect?', 'Runtime needed?', 'UPS supplied?']),
(4031, 400, 'Solar Panel Installation', 'solar-panel-installation', true, true, ARRAY['solar panels', 'PV panels', 'roof mounting', 'string inverter'], ARRAY['How many kW system?', 'Roof type?', 'SSEG approval needed?']),
(4032, 400, 'Solar System Maintenance', 'solar-maintenance', true, true, ARRAY['solar maintenance', 'PV cleaning', 'inverter service', 'system check'], ARRAY['What size system?', 'When last serviced?', 'Any issues noticed?']);

-- Moving, Removal & Delivery (1200)
INSERT INTO service_subcategories (id, category_id, name, slug, is_active, regulated, search_tags, scoping_questions) VALUES
(12011, 1200, 'Home Removals', 'home-removals', true, false, ARRAY['furniture removal', 'house move', 'residential move', 'relocation'], ARRAY['What size property?', 'How far is the move?', 'Packing assistance needed?']),
(12012, 1200, 'Office Removals', 'office-removals', true, false, ARRAY['office move', 'commercial move', 'business relocation'], ARRAY['How many desks/workstations?', 'How far is the move?', 'After hours preferred?']);

-- Repairs & Maintenance (Specialist) (1900)
INSERT INTO service_subcategories (id, category_id, name, slug, is_active, regulated, search_tags, scoping_questions) VALUES
(19011, 1900, 'Irrigation System Repairs', 'irrigation-repairs', true, false, ARRAY['irrigation repair', 'sprinkler repair', 'drip system repair'], ARRAY['What is broken?', 'System type?', 'How extensive is the damage?']),
(19012, 1900, 'Water Pump Repairs', 'water-pump-repairs', true, false, ARRAY['pump repair', 'pressure pump repair', 'pump service'], ARRAY['What type of pump?', 'What is the problem?', 'Pump age?']);

-- PHASE 2: Mark bundled subcategories as inactive
UPDATE service_subcategories SET is_active = false, updated_at = now() 
WHERE id IN (
  -- Business
  15000, -- Virtual Assistant & Data Entry (if exists)
  
  -- Auto
  1301, 1302, -- Battery/Tyres, Minor Service (check actual IDs)
  
  -- Cleaning
  1101, 1102, -- Carpets/Windows, Standard/Deep (check actual IDs)
  
  -- Security
  603, 602, -- CCTV/Alarms/Access, Gates/Garage
  
  -- Plumbing
  203, 201, 204, -- Bathroom/Kitchen, Leaks/Taps, Rainwater/Pumps/Gutters
  
  -- Gardening
  1003, 1004, -- Irrigation/Boreholes, Lawn & Garden
  
  -- Carpentry
  801, 802, -- Cabinets/Shelving, Doors/Trims/Decking
  
  -- Painting
  701, 702, -- Interior/Exterior, Damp/Waterproofing
  
  -- Tiling
  901, 902, -- Wall/Floor, Laminate/Vinyl/Wood
  
  -- Events
  1701, 1702, -- Photographers/Videographers/DJs, Catering/Bartending
  
  -- Gas
  501, 502, -- Gas Hob/Geyser, Appliance Install/Repair
  
  -- Handyman
  104, -- Doors/Windows Hardware (check actual ID)
  
  -- Electrical
  302, 303, -- Fittings/Switches, Circuits/DB
  
  -- IT
  1401, -- Smart Home & AV (check actual ID)
  
  -- Solar
  401, 403, -- Inverter/UPS, Solar PV Array
  
  -- Moving
  1201 -- Home/Office Moves (check actual ID)
);

-- PHASE 3: Add helpful indexes for performance
CREATE INDEX IF NOT EXISTS idx_subcategories_slug ON service_subcategories(slug) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_subcategories_category ON service_subcategories(category_id) WHERE is_active = true;

-- Note: Data migration for existing tasks, tasker_skills, and tasker_service_areas 
-- will be handled in a separate update query after this migration is approved