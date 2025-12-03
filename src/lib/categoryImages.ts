// Category placeholder images mapping
import categoryHomeMaintenance from "@/assets/category-home-maintenance.jpg";
import categoryPlumbing from "@/assets/category-plumbing.jpg";
import categoryElectrical from "@/assets/category-electrical.jpg";
import categorySolar from "@/assets/category-solar.jpg";
import categoryGas from "@/assets/category-gas.jpg";
import categorySecurity from "@/assets/category-security.jpg";
import categoryPainting from "@/assets/category-painting.jpg";
import categoryCarpentry from "@/assets/category-carpentry.jpg";
import categoryTiling from "@/assets/category-tiling.jpg";
import categoryGardenOutdoor from "@/assets/category-garden-outdoor.jpg";
import categoryCleaning from "@/assets/category-cleaning.jpg";
import categoryDeliveryMoving from "@/assets/category-delivery-moving.jpg";
import categoryCarCare from "@/assets/category-car-care.jpg";
import categoryTechSupport from "@/assets/category-tech-support.jpg";
import categoryBusiness from "@/assets/category-business.jpg";
import categoryWebDesign from "@/assets/category-web-design.jpg";
import categoryEvents from "@/assets/category-events.jpg";
import categoryLessons from "@/assets/category-lessons.jpg";
import categoryRepairs from "@/assets/category-repairs.jpg";
import categoryCompliance from "@/assets/category-compliance.jpg";
import categoryDefault from "@/assets/category-default.jpg";

// Map parent category slugs to their placeholder images
const parentCategoryImages: Record<string, string> = {
  "handyman-home": categoryHomeMaintenance,
  "plumbing-water": categoryPlumbing,
  "electrical-lighting": categoryElectrical,
  "solar-backup-power": categorySolar,
  "gas-appliances": categoryGas,
  "security-fencing-access": categorySecurity,
  "painting-roofing-waterproofing": categoryPainting,
  "carpentry-joinery-cabinetry": categoryCarpentry,
  "tiling-flooring-paving": categoryTiling,
  "gardening-landscaping-outdoor": categoryGardenOutdoor,
  "cleaning-housekeeping": categoryCleaning,
  "moving-removal-delivery": categoryDeliveryMoving,
  "auto-mobile-services": categoryCarCare,
  "it-devices-smart-home": categoryTechSupport,
  "business-admin-bookkeeping": categoryBusiness,
  "web-design-marketing": categoryWebDesign,
  "events-hospitality": categoryEvents,
  "lessons-coaching": categoryLessons,
  "specialist-repairs-maintenance": categoryRepairs,
  "compliance-certificates": categoryCompliance,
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
};

export const getCategoryImage = (categorySlug?: string | null): string => {
  if (!categorySlug) return categoryDefault;
  
  // First check if it's a parent category slug
  if (parentCategoryImages[categorySlug]) {
    return parentCategoryImages[categorySlug];
  }
  
  // Then check if it's a subcategory slug and get parent's image
  const parentSlug = subcategoryToParent[categorySlug];
  if (parentSlug && parentCategoryImages[parentSlug]) {
    return parentCategoryImages[parentSlug];
  }
  
  return categoryDefault;
};

// Export for backwards compatibility
export const categoryImageMap = parentCategoryImages;
