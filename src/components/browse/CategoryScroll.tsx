import { Badge } from "@/components/ui/badge";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { 
  Wrench, 
  Home, 
  Zap, 
  Car, 
  Sparkles, 
  Camera, 
  Laptop,
  Paintbrush,
  Truck,
  PlusCircle
} from "lucide-react";
import { cn } from "@/lib/utils";

interface CategoryScrollProps {
  selectedCategories: string[];
  onCategoryClick: (category: string) => void;
  subcategories: Array<{ id: number | string; name: string; slug: string; category_id: number | string }>;
}

const categoryIcons: Record<string, any> = {
  handyman: Wrench,
  home: Home,
  electrical: Zap,
  automotive: Car,
  cleaning: Sparkles,
  photography: Camera,
  tech: Laptop,
  creative: Paintbrush,
  moving: Truck,
};

export const CategoryScroll = ({ 
  selectedCategories, 
  onCategoryClick,
  subcategories 
}: CategoryScrollProps) => {
  // Get unique categories for display (first 10 subcategories)
  const displayCategories = subcategories?.slice(0, 10) || [];

  if (!displayCategories.length) {
    return null;
  }

  return (
    <div className="bg-background border-b border-border">
      <ScrollArea className="w-full whitespace-nowrap">
        <div className="flex gap-2 px-4 py-3">
          {displayCategories.map((subcat) => {
            const isSelected = selectedCategories.includes(subcat.slug);
            const IconComponent = categoryIcons[subcat.slug] || PlusCircle;
            
            return (
              <button
                key={subcat.id}
                onClick={() => onCategoryClick(subcat.slug)}
                className={cn(
                  "inline-flex flex-col items-center gap-1.5 px-3 py-2 rounded-lg border transition-all",
                  isSelected 
                    ? "bg-primary border-primary text-primary-foreground" 
                    : "bg-background border-border hover:border-primary/50"
                )}
              >
                <IconComponent className="h-5 w-5" />
                <span className="text-[10px] font-medium whitespace-nowrap">
                  {subcat.name}
                </span>
              </button>
            );
          })}
        </div>
        <ScrollBar orientation="horizontal" className="hidden" />
      </ScrollArea>
    </div>
  );
};