import { useMemo } from "react";

// Import summer images
import poolCleaning from "@/assets/seasonal-pool-cleaning.jpg";
import airconService from "@/assets/seasonal-aircon-service.jpg";
import gardenMakeover from "@/assets/seasonal-garden-makeover.jpg";
import outdoorPainting from "@/assets/seasonal-outdoor-painting.jpg";

// Import autumn images
import gutterCleaning from "@/assets/seasonal-gutter-cleaning.jpg";
import roofInspection from "@/assets/seasonal-roof-inspection.jpg";
import windowSealing from "@/assets/seasonal-window-sealing.jpg";
import gardenCleanup from "@/assets/seasonal-garden-cleanup.jpg";

// Import winter images
import heaterService from "@/assets/seasonal-heater-service.jpg";
import chimneySweep from "@/assets/seasonal-chimney-sweep.jpg";
import plumbingCheck from "@/assets/seasonal-plumbing-check.jpg";
import insulation from "@/assets/seasonal-insulation.jpg";

// Import spring images
import deepCleaning from "@/assets/seasonal-deep-cleaning.jpg";
import pestControl from "@/assets/seasonal-pest-control.jpg";
import solarCleaning from "@/assets/seasonal-solar-cleaning.jpg";
import deckRestoration from "@/assets/seasonal-deck-restoration.jpg";

export interface SeasonalSuggestion {
  title: string;
  description: string;
  icon: string;
  subcategory_slug: string;
  color: string;
  image?: string;
}

// South African seasons and relevant services
const seasonalData: Record<string, SeasonalSuggestion[]> = {
  summer: [ // Dec, Jan, Feb
    { title: "Summer Pool Cleaning", description: "Get your pool sparkling clean and ready for the hot summer days. Professional cleaning, chemical balancing, and filter maintenance included.", icon: "Waves", subcategory_slug: "pool-maintenance", color: "bg-blue-500/10 text-blue-600", image: poolCleaning },
    { title: "Summer Air-Con Service", description: "Beat the summer heat with a professionally serviced air conditioner. Full inspection, cleaning, and gas top-up to keep you cool all season.", icon: "Wind", subcategory_slug: "aircon-service", color: "bg-cyan-500/10 text-cyan-600", image: airconService },
    { title: "Summer Garden Makeover", description: "Transform your outdoor space this summer with professional landscaping. Perfect weather for new plantings, lawn care, and garden design.", icon: "Flower2", subcategory_slug: "landscaping", color: "bg-green-500/10 text-green-600", image: gardenMakeover },
    { title: "Summer Outdoor Painting", description: "Take advantage of the dry summer weather for exterior painting. Ideal conditions for long-lasting, beautiful results on your home.", icon: "Paintbrush", subcategory_slug: "exterior-painting", color: "bg-amber-500/10 text-amber-600", image: outdoorPainting },
  ],
  autumn: [ // Mar, Apr, May
    { title: "Autumn Gutter Cleaning", description: "Prepare your gutters for winter rains. Clear leaves and debris to prevent blockages and water damage before the wet season arrives.", icon: "CloudRain", subcategory_slug: "gutter-cleaning", color: "bg-orange-500/10 text-orange-600", image: gutterCleaning },
    { title: "Autumn Roof Inspection", description: "Get your roof checked before winter storms hit. Professional inspection to identify and fix any issues before they become costly problems.", icon: "Home", subcategory_slug: "roof-inspection", color: "bg-slate-500/10 text-slate-600", image: roofInspection },
    { title: "Autumn Window Sealing", description: "Seal your windows before winter to keep the cold out and warmth in. Reduce energy bills and improve comfort during the colder months.", icon: "Square", subcategory_slug: "window-repair", color: "bg-gray-500/10 text-gray-600", image: windowSealing },
    { title: "Autumn Garden Cleanup", description: "Clear fallen leaves and prepare your garden for winter dormancy. Pruning, mulching, and general maintenance to protect your plants.", icon: "Leaf", subcategory_slug: "garden-maintenance", color: "bg-amber-500/10 text-amber-600", image: gardenCleanup },
  ],
  winter: [ // Jun, Jul, Aug
    { title: "Winter Heater Service", description: "Stay warm this winter with a professionally serviced heater. Full inspection, cleaning, and safety checks to ensure efficient, safe heating.", icon: "Flame", subcategory_slug: "heater-repair", color: "bg-red-500/10 text-red-600", image: heaterService },
    { title: "Winter Chimney Sweep", description: "Ensure safe fireplace use this winter with a professional chimney sweep. Remove soot buildup and check for blockages before lighting fires.", icon: "Wind", subcategory_slug: "chimney-cleaning", color: "bg-gray-500/10 text-gray-600", image: chimneySweep },
    { title: "Winter Plumbing Check", description: "Protect your pipes from winter damage. Professional inspection to identify vulnerable pipes and prevent costly frozen pipe emergencies.", icon: "Wrench", subcategory_slug: "plumbing-inspection", color: "bg-blue-500/10 text-blue-600", image: plumbingCheck },
    { title: "Winter Insulation Install", description: "Reduce heating costs this winter with proper insulation. Professional installation to keep your home warm and energy efficient all season.", icon: "Thermometer", subcategory_slug: "insulation", color: "bg-purple-500/10 text-purple-600", image: insulation },
  ],
  spring: [ // Sep, Oct, Nov
    { title: "Spring Deep Cleaning", description: "Give your home a fresh start with professional spring cleaning. Thorough deep clean of every room to welcome the new season.", icon: "Sparkles", subcategory_slug: "deep-cleaning", color: "bg-pink-500/10 text-pink-600", image: deepCleaning },
    { title: "Spring Pest Control", description: "Stop pests before they start this spring. Professional treatment to protect your home as insects and pests become active again.", icon: "Bug", subcategory_slug: "pest-control", color: "bg-green-500/10 text-green-600", image: pestControl },
    { title: "Spring Solar Panel Clean", description: "Maximize your solar efficiency this spring. Professional cleaning to remove winter grime and boost power generation as days get longer.", icon: "Sun", subcategory_slug: "solar-panel-cleaning", color: "bg-yellow-500/10 text-yellow-600", image: solarCleaning },
    { title: "Spring Deck Restoration", description: "Refresh your outdoor living space for spring entertaining. Professional deck cleaning, staining, and repairs to get ready for the warmer months.", icon: "TreePine", subcategory_slug: "deck-maintenance", color: "bg-amber-500/10 text-amber-600", image: deckRestoration },
  ],
};

const getSeason = (): string => {
  const month = new Date().getMonth();
  if (month >= 11 || month <= 1) return "summer";
  if (month >= 2 && month <= 4) return "autumn";
  if (month >= 5 && month <= 7) return "winter";
  return "spring";
};

export const useSeasonalSuggestions = () => {
  const suggestions = useMemo(() => {
    const season = getSeason();
    return {
      season,
      suggestions: seasonalData[season] || seasonalData.summer,
    };
  }, []);

  return suggestions;
};
