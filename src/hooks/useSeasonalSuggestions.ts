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
    { title: "Pool Cleaning", description: "Get your pool summer-ready", icon: "Waves", subcategory_slug: "pool-maintenance", color: "bg-blue-500/10 text-blue-600", image: poolCleaning },
    { title: "Air-Con Service", description: "Beat the heat", icon: "Wind", subcategory_slug: "aircon-service", color: "bg-cyan-500/10 text-cyan-600", image: airconService },
    { title: "Garden Makeover", description: "Perfect weather for landscaping", icon: "Flower2", subcategory_slug: "landscaping", color: "bg-green-500/10 text-green-600", image: gardenMakeover },
    { title: "Outdoor Painting", description: "Ideal dry conditions", icon: "Paintbrush", subcategory_slug: "exterior-painting", color: "bg-amber-500/10 text-amber-600", image: outdoorPainting },
  ],
  autumn: [ // Mar, Apr, May
    { title: "Gutter Cleaning", description: "Prepare for winter rains", icon: "CloudRain", subcategory_slug: "gutter-cleaning", color: "bg-orange-500/10 text-orange-600", image: gutterCleaning },
    { title: "Roof Inspection", description: "Check before the storms", icon: "Home", subcategory_slug: "roof-inspection", color: "bg-slate-500/10 text-slate-600", image: roofInspection },
    { title: "Window Sealing", description: "Keep the cold out", icon: "Square", subcategory_slug: "window-repair", color: "bg-gray-500/10 text-gray-600", image: windowSealing },
    { title: "Garden Cleanup", description: "Clear fallen leaves", icon: "Leaf", subcategory_slug: "garden-maintenance", color: "bg-amber-500/10 text-amber-600", image: gardenCleanup },
  ],
  winter: [ // Jun, Jul, Aug
    { title: "Heater Service", description: "Stay warm this winter", icon: "Flame", subcategory_slug: "heater-repair", color: "bg-red-500/10 text-red-600", image: heaterService },
    { title: "Chimney Sweep", description: "Safe fireplace use", icon: "Wind", subcategory_slug: "chimney-cleaning", color: "bg-gray-500/10 text-gray-600", image: chimneySweep },
    { title: "Plumbing Check", description: "Prevent frozen pipes", icon: "Wrench", subcategory_slug: "plumbing-inspection", color: "bg-blue-500/10 text-blue-600", image: plumbingCheck },
    { title: "Insulation Install", description: "Reduce heating costs", icon: "Thermometer", subcategory_slug: "insulation", color: "bg-purple-500/10 text-purple-600", image: insulation },
  ],
  spring: [ // Sep, Oct, Nov
    { title: "Deep Cleaning", description: "Spring clean your home", icon: "Sparkles", subcategory_slug: "deep-cleaning", color: "bg-pink-500/10 text-pink-600", image: deepCleaning },
    { title: "Pest Control", description: "Stop bugs before they start", icon: "Bug", subcategory_slug: "pest-control", color: "bg-green-500/10 text-green-600", image: pestControl },
    { title: "Solar Panel Clean", description: "Maximize efficiency", icon: "Sun", subcategory_slug: "solar-panel-cleaning", color: "bg-yellow-500/10 text-yellow-600", image: solarCleaning },
    { title: "Deck Restoration", description: "Refresh outdoor spaces", icon: "TreePine", subcategory_slug: "deck-maintenance", color: "bg-amber-500/10 text-amber-600", image: deckRestoration },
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
