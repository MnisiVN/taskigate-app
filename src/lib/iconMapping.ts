import { 
  Hammer, 
  Droplet, 
  Zap, 
  Sun, 
  Flame, 
  Shield, 
  Paintbrush, 
  Wrench,
  Grid,
  Leaf,
  Sparkles,
  Truck,
  Car,
  Wifi,
  Briefcase,
  Globe,
  Calendar,
  GraduationCap,
  FileCheck,
  Trees,
  Package,
  Camera,
  Book,
  Laptop,
  LucideIcon
} from "lucide-react";

const iconMap: Record<string, LucideIcon> = {
  Hammer,
  Droplet,
  Zap,
  Sun,
  Flame,
  Shield,
  Paintbrush,
  Wrench,
  Grid,
  Leaf,
  Sparkles,
  Truck,
  Car,
  Wifi,
  Briefcase,
  Globe,
  Calendar,
  GraduationCap,
  FileCheck,
  Trees,
  Package,
  Camera,
  Book,
  Laptop,
  Broom: Sparkles, // Using Sparkles as Broom doesn't exist
  Saw: Wrench, // Using Wrench as fallback for Saw
};

export const getCategoryIcon = (iconName: string): LucideIcon => {
  return iconMap[iconName] || Hammer; // Default to Hammer if icon not found
};
