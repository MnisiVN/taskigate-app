// Category placeholder images mapping - Cartoon/Illustrated style
import categoryHandyman from "@/assets/categories/handyman-home.png";
import categoryPlumbing from "@/assets/categories/plumbing-water.png";
import categoryElectrical from "@/assets/categories/electrical-lighting.png";
import categorySolar from "@/assets/categories/solar-backup-power.png";
import categoryGas from "@/assets/categories/gas-appliances.png";
import categorySecurity from "@/assets/categories/security-fencing.png";
import categoryPainting from "@/assets/categories/painting-roofing.png";
import categoryCarpentry from "@/assets/categories/carpentry-joinery.png";
import categoryTiling from "@/assets/categories/tiling-flooring.png";
import categoryGarden from "@/assets/categories/gardening-outdoor.png";
import categoryCleaning from "@/assets/categories/cleaning-housekeeping.png";
import categoryMoving from "@/assets/categories/moving-delivery.png";
import categoryAuto from "@/assets/categories/auto-services.png";
import categoryTech from "@/assets/categories/tech-devices.png";
import categoryBusiness from "@/assets/categories/business-admin.png";
import categoryWebDesign from "@/assets/categories/web-design.png";
import categoryEvents from "@/assets/categories/events-hospitality.png";
import categoryLessons from "@/assets/categories/lessons-coaching.png";
import categoryRepairs from "@/assets/categories/repairs-specialist.png";
import categoryCompliance from "@/assets/categories/compliance-certificates.png";
import categoryBeauty from "@/assets/categories/beauty-grooming.png";
import categoryDefault from "@/assets/categories/default-category.png";

// Map parent category slugs to their placeholder images
const parentCategoryImages: Record<string, string> = {
  "handyman-home": categoryHandyman,
  "plumbing-water": categoryPlumbing,
  "electrical-lighting": categoryElectrical,
  "solar-backup-power": categorySolar,
  "gas-appliances": categoryGas,
  "security-fencing-access": categorySecurity,
  "painting-roofing-waterproofing": categoryPainting,
  "carpentry-joinery-cabinetry": categoryCarpentry,
  "tiling-flooring-paving": categoryTiling,
  "gardening-landscaping-outdoor": categoryGarden,
  "cleaning-housekeeping": categoryCleaning,
  "moving-removal-delivery": categoryMoving,
  "auto-mobile-services": categoryAuto,
  "it-devices-smart-home": categoryTech,
  "business-admin-bookkeeping": categoryBusiness,
  "web-design-marketing": categoryWebDesign,
  "events-hospitality": categoryEvents,
  "lessons-coaching": categoryLessons,
  "specialist-repairs-maintenance": categoryRepairs,
  "compliance-certificates": categoryCompliance,
  "beauty-grooming": categoryBeauty,
};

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

// Cache for database image URLs
let dbImageCache: Record<string, string> | null = null;

// Function to set database image cache (called by useCategoryImages hook)
export const setDbImageCache = (cache: Record<string, string>) => {
  dbImageCache = cache;
};

// Get category image - checks DB cache first, then falls back to static images
export const getCategoryImage = (categorySlug?: string | null, dbImageUrl?: string | null): string => {
  // If a direct DB image URL is provided, use it
  if (dbImageUrl) return dbImageUrl;
  
  if (!categorySlug) return categoryDefault;
  
  // Check DB cache for this category's image
  if (dbImageCache && dbImageCache[categorySlug]) {
    return dbImageCache[categorySlug];
  }
  
  // Fall back to static imports - first check if it's a parent category slug
  if (parentCategoryImages[categorySlug]) {
    return parentCategoryImages[categorySlug];
  }
  
  // Then check if it's a subcategory slug and get parent's image
  const parentSlug = subcategoryToParent[categorySlug];
  if (parentSlug) {
    // Check DB cache for parent
    if (dbImageCache && dbImageCache[parentSlug]) {
      return dbImageCache[parentSlug];
    }
    // Fall back to static
    if (parentCategoryImages[parentSlug]) {
      return parentCategoryImages[parentSlug];
    }
  }
  
  return categoryDefault;
};

// Get parent category slug from subcategory slug
export const getParentCategorySlug = (subcategorySlug: string): string | null => {
  return subcategoryToParent[subcategorySlug] || null;
};

// Export for backwards compatibility
export const categoryImageMap = parentCategoryImages;

// Export default image
export const defaultCategoryImage = categoryDefault;
