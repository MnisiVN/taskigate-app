-- Insert subcategories (Part 2: Categories 700-1200)
INSERT INTO public.service_subcategories (id, category_id, slug, name, description, regulated, ruleset_ref, search_tags, scoping_questions, is_active) VALUES
-- Painting & Waterproofing (700)
(701, 700, 'interior-exterior-paint', 'Interior/Exterior Painting', 'Professional painting services', false, NULL, ARRAY['painting','prep','primer','Dulux','Plascon','cornices','feature wall'], ARRAY['Rooms/areas and m² estimate?','Current paint condition (peeling/damp)?','Colour and finish?','Photos of walls/ceilings.'], true),
(702, 700, 'damp-waterproofing', 'Damp Proofing & Waterproofing', 'Waterproofing solutions', false, NULL, ARRAY['damp','waterproofing','torch-on','membrane','flashing','gutter leaks'], ARRAY['Type of damp (rising/penetrating/condensation)?','Roof/balcony/basement?','Photos of affected areas.','Access considerations.'], true),
(703, 700, 'roof-repairs-coatings', 'Roof Repairs & Coatings', 'Roof maintenance', false, NULL, ARRAY['roof tiles','IBR','valley','ridge','coating','leak'], ARRAY['Roof type and pitch?','Leak locations?','Photos of roof and access points.','Height/safety constraints?'], true),

-- Carpentry & Cabinetry (800)
(801, 800, 'custom-cabinets-shelves', 'Custom Cabinets & Shelving', 'Custom woodwork', false, NULL, ARRAY['cupboards','BIC','kitchen cabinets','floating shelves','MDF','ply'], ARRAY['Dimensions and sketches?','Material/finish?','Hardware/hinges preference?','Photos of space.'], true),
(802, 800, 'doors-trims-decking', 'Doors, Trims & Decking', 'Carpentry work', false, NULL, ARRAY['door hanging','skirting','architrave','decking','balustrade'], ARRAY['Scope details?','Timber type?','Photos of area.','Outdoor exposure?'], true),

-- Tiling & Flooring (900)
(901, 900, 'wall-floor-tiling', 'Wall & Floor Tiling', 'Tiling services', false, NULL, ARRAY['tile','grout','screed','porcelain','ceramic','mosaic'], ARRAY['Area m²?','Tile size/type?','Existing substrate?','Photos of area.'], true),
(902, 900, 'laminate-vinyl-wood', 'Laminate, Vinyl & Wood', 'Flooring installation', false, NULL, ARRAY['laminate','vinyl','engineered wood','sanding','sealing'], ARRAY['Room sizes?','Subfloor condition?','Skirting/beading?','Photos.'], true),
(903, 900, 'paving-driveways', 'Paving & Driveways', 'Paving services', false, NULL, ARRAY['pavers','edging','compaction','drainage'], ARRAY['Area m²?','Soil/subgrade condition?','Load (cars)?','Photos.'], true),

-- Gardening & Landscaping (1000)
(1001, 1000, 'lawn-garden-care', 'Lawn & Garden Care', 'Garden maintenance', false, NULL, ARRAY['mowing','weeding','hedge','pruning','mulch'], ARRAY['Garden size?','Green waste removal?','Water access?','Photos.'], true),
(1002, 1000, 'tree-felling-trimming', 'Tree Felling & Trimming', 'Tree services', false, NULL, ARRAY['tree removal','arborist','stump','permit'], ARRAY['Tree height/species?','Near power lines/buildings?','Stump removal?','Photos.'], true),
(1003, 1000, 'irrigation-borehole-pumps', 'Irrigation, Boreholes & Pumps', 'Irrigation systems', false, NULL, ARRAY['sprinklers','drip','borehole','pressure pump'], ARRAY['Existing system?','Zones/coverage?','Pump specs?','Photos.'], true),

-- Cleaning & Housekeeping (1100)
(1101, 1100, 'standard-deep-clean', 'Standard/Deep Cleans', 'House cleaning', false, NULL, ARRAY['house clean','deep clean','end of lease','move out','spring clean'], ARRAY['Bedrooms/bathrooms?','Pets present?','Supplies provided?','Photos or floor plan.'], true),
(1102, 1100, 'carpets-upholstery-windows', 'Carpets, Upholstery & Windows', 'Specialized cleaning', false, NULL, ARRAY['carpet cleaning','sofa','mattress','window cleaning'], ARRAY['Material types?','Stain/soiling level?','Storey height/access?','Photos.'], true),

-- Moving & Delivery (1200)
(1201, 1200, 'man-with-bakkie', 'Man with Bakkie (Small Moves)', 'Small moves', false, NULL, ARRAY['bakkie','small move','furniture pickup','tip run','rubble removal'], ARRAY['Item list and dimensions?','Stairs/elevator?','Pickup & drop suburbs?','Photos.'], true),
(1202, 1200, 'home-office-moves', 'Home/Office Moves', 'Removals', false, NULL, ARRAY['moving','removalist','packing','boxes','insurance'], ARRAY['Bedrooms/office size?','Packing required?','Distance?','Inventory/photos.'], true),
(1203, 1200, 'courier-parcel-delivery', 'Courier & Parcel Delivery', 'Courier services', false, NULL, ARRAY['courier','delivery','same day','documents'], ARRAY['Parcel size/weight?','Fragile?','Pickup/drop details?','Time window?'], true)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  search_tags = EXCLUDED.search_tags,
  scoping_questions = EXCLUDED.scoping_questions;