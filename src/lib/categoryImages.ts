// Category image utility - uses database URLs with local fallback
import categoryDefault from "@/assets/categories/default-category.png";

// Map subcategory slugs to their parent category slugs
const subcategoryToParent: Record<string, string> = {
  // Handyman & Home Maintenance
  "handyman-odd-jobs": "handyman-home",
  "assembly-flatpack": "handyman-home",
  "mounting-hanging": "handyman-home",
  
  // Plumbing & Water
  "geyser-repair-replace": "plumbing-water",
  "bathroom-plumbing": "plumbing-water",
  "kitchen-plumbing": "plumbing-water",
  "leak-detection-repair": "plumbing-water",
  "tap-fixture-installation": "plumbing-water",
  "general-plumbing-repairs": "plumbing-water",
  "rainwater-harvesting": "plumbing-water",
  "water-pumps": "plumbing-water",
  "gutters": "plumbing-water",
  
  // Electrical & Lighting
  "electrical-fault-finding": "electrical-lighting",
  "light-fitting-installation": "electrical-lighting",
  "electrical-repairs": "electrical-lighting",
  "db-board-upgrades": "electrical-lighting",
  "rewiring": "electrical-lighting",
  
  // Solar & Backup Power
  "battery-storage": "solar-backup-power",
  "sseg-paperwork": "solar-backup-power",
  "solar-panel-installation": "solar-backup-power",
  "inverter-installation": "solar-backup-power",
  "ups-installation": "solar-backup-power",
  
  // Gas & Appliances
  "gas-hob": "gas-appliances",
  "gas-geyser": "gas-appliances",
  "gas-installation": "gas-appliances",
  "appliance-repair": "gas-appliances",
  
  // Security, Fencing & Access
  "electric-fencing": "security-fencing-access",
  "cctv-installation-repair": "security-fencing-access",
  "alarm-systems": "security-fencing-access",
  "access-control": "security-fencing-access",
  "gate-automation-repairs": "security-fencing-access",
  "garage-door-motor": "security-fencing-access",
  
  // Painting, Roofing & Waterproofing
  "roof-repairs-coatings": "painting-roofing-waterproofing",
  "interior-painting": "painting-roofing-waterproofing",
  "exterior-painting": "painting-roofing-waterproofing",
  "waterproofing": "painting-roofing-waterproofing",
  
  // Carpentry, Joinery & Cabinetry
  "kitchen-bathroom-cabinets": "carpentry-joinery-cabinetry",
  "built-in-wardrobes": "carpentry-joinery-cabinetry",
  "shelving-storage": "carpentry-joinery-cabinetry",
  "door-window-repairs": "carpentry-joinery-cabinetry",
  "custom-furniture": "carpentry-joinery-cabinetry",
  
  // Tiling, Flooring & Paving
  "paving-driveways": "tiling-flooring-paving",
  "floor-tiling": "tiling-flooring-paving",
  "wall-tiling": "tiling-flooring-paving",
  "laminate-vinyl-flooring": "tiling-flooring-paving",
  "wooden-flooring": "tiling-flooring-paving",
  
  // Gardening, Landscaping & Outdoor
  "lawn-garden-care": "gardening-landscaping-outdoor",
  "tree-felling-trimming": "gardening-landscaping-outdoor",
  "irrigation-systems": "gardening-landscaping-outdoor",
  "borehole": "gardening-landscaping-outdoor",
  "garden-pumps": "gardening-landscaping-outdoor",
  "lawn-mowing": "gardening-landscaping-outdoor",
  "garden-maintenance": "gardening-landscaping-outdoor",
  "hedge-trimming-pruning": "gardening-landscaping-outdoor",
  "landscaping": "gardening-landscaping-outdoor",
  "pool-maintenance": "gardening-landscaping-outdoor",
  
  // Cleaning & Housekeeping
  "carpet-upholstery-cleaning": "cleaning-housekeeping",
  "window-cleaning": "cleaning-housekeeping",
  "standard-house-cleaning": "cleaning-housekeeping",
  "deep-cleaning": "cleaning-housekeeping",
  "post-construction-cleaning": "cleaning-housekeeping",
  
  // Moving, Removal & Delivery
  "home-office-moves": "moving-removal-delivery",
  "courier-parcel-delivery": "moving-removal-delivery",
  "furniture-delivery": "moving-removal-delivery",
  "rubble-removal": "moving-removal-delivery",
  
  // Auto Services (Mobile)
  "battery-jump-starts": "auto-mobile-services",
  "tyre-replacement-repairs": "auto-mobile-services",
  "minor-car-servicing": "auto-mobile-services",
  "car-wash-detailing": "auto-mobile-services",
  
  // IT, Devices & Smart Home
  "smart-home-av": "it-devices-smart-home",
  "wifi-network-setup": "it-devices-smart-home",
  "computer-repairs": "it-devices-smart-home",
  "phone-tablet-repairs": "it-devices-smart-home",
  "printer-setup": "it-devices-smart-home",
  
  // Business, Admin & Bookkeeping
  "virtual-assistant-data-entry": "business-admin-bookkeeping",
  "bookkeeping-basic-accounting": "business-admin-bookkeeping",
  "virtual-assistant": "business-admin-bookkeeping",
  "data-entry-transcription": "business-admin-bookkeeping",
  "bookkeeping": "business-admin-bookkeeping",
  "accounting-tax-prep": "business-admin-bookkeeping",
  
  // Web, Design & Marketing
  "websites-no-code": "web-design-marketing",
  "graphic-design-content": "web-design-marketing",
  "seo-digital-marketing": "web-design-marketing",
  "social-media-management": "web-design-marketing",
  
  // Events & Hospitality
  "event-planning": "events-hospitality",
  "catering": "events-hospitality",
  "photography-videography": "events-hospitality",
  "dj-entertainment": "events-hospitality",
  
  // Lessons & Coaching
  "tutoring-caps-ieb": "lessons-coaching",
  "fitness-sport-coaching": "lessons-coaching",
  "music-lessons": "lessons-coaching",
  "language-lessons": "lessons-coaching",
  "driving-lessons": "lessons-coaching",
  
  // Specialist Repairs & Maintenance
  "gate-garage-repair": "specialist-repairs-maintenance",
  "irrigation-pumps-repair": "specialist-repairs-maintenance",
  "pest-control": "specialist-repairs-maintenance",
  "appliance-repairs": "specialist-repairs-maintenance",
  
  // Compliance Certificates
  "coc-electrical": "compliance-certificates",
  "coc-plumbing": "compliance-certificates",
  "coc-gas": "compliance-certificates",
  "coc-electric-fence": "compliance-certificates",
  "sseg-approval": "compliance-certificates",
  
  // Beauty & Grooming
  "hair-styling": "beauty-grooming",
  "makeup-artist": "beauty-grooming",
  "nail-technician": "beauty-grooming",
  "massage-therapy": "beauty-grooming",
};

// Cache for database image URLs (populated by useServiceCategories hook)
let dbImageCache: Record<string, string> | null = null;

// Cache for subcategory image URLs (populated by useServiceSubcategories hook)
let dbSubcategoryImageCache: Record<string, string> | null = null;

// Function to set database image cache (called by useServiceCategories hook)
export const setDbImageCache = (cache: Record<string, string>) => {
  dbImageCache = cache;
};

// Function to set subcategory image cache (called by useServiceSubcategories hook)
export const setDbSubcategoryImageCache = (cache: Record<string, string>) => {
  dbSubcategoryImageCache = cache;
};

// Get category image - checks subcategory cache first, then DB cache, then falls back to default
export const getCategoryImage = (categorySlug?: string | null, dbImageUrl?: string | null): string => {
  // If a direct DB image URL is provided (highest priority)
  if (dbImageUrl) return dbImageUrl;
  
  if (!categorySlug) return categoryDefault;
  
  // Check subcategory cache first (for subcategory-specific images)
  if (dbSubcategoryImageCache && dbSubcategoryImageCache[categorySlug]) {
    return dbSubcategoryImageCache[categorySlug];
  }
  
  // Check DB cache for this category's image
  if (dbImageCache && dbImageCache[categorySlug]) {
    return dbImageCache[categorySlug];
  }
  
  // Check if it's a subcategory slug and get parent's image from cache
  const parentSlug = subcategoryToParent[categorySlug];
  if (parentSlug && dbImageCache && dbImageCache[parentSlug]) {
    return dbImageCache[parentSlug];
  }
  
  return categoryDefault;
};

// Get parent category slug from subcategory slug
export const getParentCategorySlug = (subcategorySlug: string): string | null => {
  return subcategoryToParent[subcategorySlug] || null;
};

// Export default image
export const defaultCategoryImage = categoryDefault;

// Legacy export for backwards compatibility (empty now, use DB cache)
export const categoryImageMap: Record<string, string> = {};
