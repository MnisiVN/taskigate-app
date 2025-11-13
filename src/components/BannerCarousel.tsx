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
    subtitle: "Post a task and get bids in minutes",
    gradient: "gradient-primary",
  },
  {
    id: "2",
    title: "Verified Taskers Near You",
    subtitle: "Johannesburg • Pretoria • Durban • Cape Town",
    gradient: "gradient-secondary",
  },
  {
    id: "3",
    title: "Refer & Earn R50",
    subtitle: "Invite friends and get rewards",
    gradient: "gradient-tertiary",
  },
  {
    id: "4",
    title: "TradeSafe Escrow 🔒",
    subtitle: "We've got your back — your payment is safe",
    gradient: "gradient-quaternary",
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
                "w-full shrink-0 h-[280px] rounded-3xl flex flex-col items-start justify-end p-6 text-left",
                banner.gradient
              )}
            >
              <h3 className="text-2xl font-bold text-foreground mb-2">
                {banner.title}
              </h3>
              {banner.subtitle && (
                <p className="text-muted-foreground text-base">{banner.subtitle}</p>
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
