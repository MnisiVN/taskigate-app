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

// Map category slugs to their placeholder images
export const categoryImageMap: Record<string, string> = {
  // Handyman & Home Maintenance
  "handyman-home": categoryHomeMaintenance,
  
  // Plumbing & Water
  "plumbing-water": categoryPlumbing,
  
  // Electrical & Lighting
  "electrical-lighting": categoryElectrical,
  
  // Solar, Backup Power & Inverters
  "solar-backup-power": categorySolar,
  
  // Gas & Appliances
  "gas-appliances": categoryGas,
  
  // Security, Fencing & Access
  "security-fencing-access": categorySecurity,
  
  // Painting, Waterproofing & Roofing
  "painting-roofing-waterproofing": categoryPainting,
  
  // Carpentry, Joinery & Cabinetry
  "carpentry-joinery-cabinetry": categoryCarpentry,
  
  // Tiling, Flooring & Paving
  "tiling-flooring-paving": categoryTiling,
  
  // Gardening, Landscaping & Outdoor
  "gardening-landscaping-outdoor": categoryGardenOutdoor,
  
  // Cleaning & Housekeeping
  "cleaning-housekeeping": categoryCleaning,
  
  // Moving, Removal & Delivery
  "moving-removal-delivery": categoryDeliveryMoving,
  
  // Auto Services (Mobile)
  "auto-mobile-services": categoryCarCare,
  
  // IT, Devices & Smart Home
  "it-devices-smart-home": categoryTechSupport,
  
  // Business, Admin & Bookkeeping
  "business-admin-bookkeeping": categoryBusiness,
  
  // Web, Design & Marketing
  "web-design-marketing": categoryWebDesign,
  
  // Events & Hospitality
  "events-hospitality": categoryEvents,
  
  // Lessons & Coaching
  "lessons-coaching": categoryLessons,
  
  // Repairs & Maintenance (Specialist)
  "specialist-repairs-maintenance": categoryRepairs,
  
  // Compliance Certificates (RSA)
  "compliance-certificates": categoryCompliance,
};

export const getCategoryImage = (categorySlug?: string | null): string => {
  if (!categorySlug) return categoryDefault;
  return categoryImageMap[categorySlug] || categoryDefault;
};
