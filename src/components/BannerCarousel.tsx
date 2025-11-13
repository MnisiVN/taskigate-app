import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface Banner {
  id: string;
  title: string;
  subtitle?: string;
  gradient: string;
  icon?: string;
}

const banners: Banner[] = [
  {
    id: "1",
    title: "Need a Hand Today?",
    subtitle: "Post your task in minutes",
    gradient: "gradient-primary",
    icon: "✨",
  },
  {
    id: "2",
    title: "Verified Taskers Near You",
    subtitle: "Quality you can trust",
    gradient: "gradient-mint",
    icon: "✓",
  },
  {
    id: "3",
    title: "Refer & Earn R50!",
    subtitle: "Share with friends",
    gradient: "gradient-coral",
    icon: "🎁",
  },
  {
    id: "4",
    title: "TradeSafe Escrow 🔒",
    subtitle: "Secure Payments",
    gradient: "gradient-primary",
    icon: "🔒",
  },
];

export const BannerCarousel = () => {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % banners.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  const goToPrevious = () => {
    setCurrent((prev) => (prev - 1 + banners.length) % banners.length);
  };

  const goToNext = () => {
    setCurrent((prev) => (prev + 1) % banners.length);
  };

  return (
    <div className="relative">
      <div className="overflow-hidden rounded-3xl">
        <div
          className="flex transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${current * 100}%)` }}
        >
          {banners.map((banner) => (
            <div
              key={banner.id}
              className={cn(
                "w-full shrink-0 p-8 text-center",
                banner.gradient
              )}
            >
              <div className="text-4xl mb-2">{banner.icon}</div>
              <h2 className="text-xl font-bold text-white mb-1">
                {banner.title}
              </h2>
              {banner.subtitle && (
                <p className="text-white/90 text-sm">{banner.subtitle}</p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Navigation Dots */}
      <div className="flex justify-center gap-2 mt-4">
        {banners.map((_, index) => (
          <button
            key={index}
            onClick={() => setCurrent(index)}
            className={cn(
              "w-2 h-2 rounded-full transition-all",
              current === index
                ? "bg-primary w-6"
                : "bg-border hover:bg-primary/50"
            )}
            aria-label={`Go to slide ${index + 1}`}
          />
        ))}
      </div>
    </div>
  );
};
