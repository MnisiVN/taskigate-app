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
    subtitle: "Post a task and get bids in minutes.",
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
    subtitle: "Invite friends and get rewards.",
    gradient: "gradient-tertiary",
  },
  {
    id: "4",
    title: "TradeSafe Escrow 🔒",
    subtitle: "We've got your back — your payment is safe.",
    gradient: "gradient-quaternary",
  },
];

export const BannerCarousel = () => {
  return (
    <div className="relative">
      <div className="flex gap-3 overflow-x-auto scrollbar-hide snap-x snap-mandatory pb-2">
        {banners.map((banner) => (
          <div
            key={banner.id}
            className={cn(
              "snap-start shrink-0 w-[85%] h-32 rounded-2xl flex flex-col items-start justify-end p-4 text-left border border-border",
              banner.gradient
            )}
          >
            <h3 className="text-sm font-bold text-foreground mb-1 m-0">
              {banner.title}
            </h3>
            {banner.subtitle && (
              <p className="text-xs text-muted-foreground m-0">{banner.subtitle}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
