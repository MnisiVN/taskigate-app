import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";

const banners = [
  {
    id: 1,
    title: "New Taskers Welcome",
    subtitle: "Get your first task done today",
    bgColor: "bg-gradient-to-br from-primary/20 to-accent/20",
    textColor: "text-foreground",
  },
  {
    id: 2,
    title: "Urgent Tasks Available",
    subtitle: "High-paying opportunities",
    bgColor: "bg-gradient-to-br from-destructive/20 to-primary/20",
    textColor: "text-foreground",
  },
  {
    id: 3,
    title: "Remote Work",
    subtitle: "Work from anywhere",
    bgColor: "bg-gradient-to-br from-accent/20 to-secondary/30",
    textColor: "text-foreground",
  },
];

export const HeroCarousel = () => {
  const [currentSlide, setCurrentSlide] = useState(0);

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % banners.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + banners.length) % banners.length);
  };

  return (
    <div className="relative w-full overflow-hidden">
      <div 
        className="flex transition-transform duration-300 ease-in-out"
        style={{ transform: `translateX(-${currentSlide * 100}%)` }}
      >
        {banners.map((banner) => (
          <div key={banner.id} className="w-full flex-shrink-0 px-4 py-3">
            <Card className={`${banner.bgColor} border-none overflow-hidden`}>
              <div className="p-6 md:p-8">
                <h2 className={`text-xl md:text-2xl font-bold ${banner.textColor} mb-1`}>
                  {banner.title}
                </h2>
                <p className={`text-sm ${banner.textColor} opacity-80`}>
                  {banner.subtitle}
                </p>
              </div>
            </Card>
          </div>
        ))}
      </div>

      {/* Navigation dots */}
      <div className="flex justify-center gap-1.5 mt-2 pb-2">
        {banners.map((_, idx) => (
          <button
            key={idx}
            onClick={() => setCurrentSlide(idx)}
            className={`w-1.5 h-1.5 rounded-full transition-all ${
              idx === currentSlide ? "bg-primary w-3" : "bg-muted-foreground/30"
            }`}
          />
        ))}
      </div>
    </div>
  );
};