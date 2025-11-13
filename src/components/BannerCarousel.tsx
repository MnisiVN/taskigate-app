import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import Lottie from "lottie-react";

interface Banner {
  id: string;
  title: string;
  subtitle?: string;
  gradient: string;
  animationUrl?: string;
}

const banners: Banner[] = [
  {
    id: "1",
    title: "Need a Hand Today?",
    subtitle: "Post a task and get bids in minutes.",
    gradient: "gradient-primary",
    animationUrl: "https://lottie.host/7d8e5e5c-8a7e-4f5a-9b3c-2e6f8d9c5a2b/3Kz9X6qY8R.json",
  },
  {
    id: "2",
    title: "Verified Taskers Near You",
    subtitle: "Johannesburg • Pretoria • Durban • Cape Town",
    gradient: "gradient-secondary",
    animationUrl: "https://lottie.host/4c5d6e7f-9a8b-4c5d-6e7f-8a9b0c1d2e3f/4Lz0Y7rZ9S.json",
  },
  {
    id: "3",
    title: "Refer & Earn R50",
    subtitle: "Invite friends and get rewards.",
    gradient: "gradient-tertiary",
    animationUrl: "https://lottie.host/8e9f0a1b-2c3d-4e5f-6a7b-8c9d0e1f2a3b/5Ma1Z8sA0T.json",
  },
  {
    id: "4",
    title: "TradeSafe Escrow 🔒",
    subtitle: "We've got your back — your payment is safe.",
    gradient: "gradient-quaternary",
    animationUrl: "https://lottie.host/9f0a1b2c-3d4e-5f6a-7b8c-9d0e1f2a3b4c/6Nb2A9tB1U.json",
  },
];

export const BannerCarousel = () => {
  return (
    <div className="relative">
      <div className="flex gap-3 overflow-x-auto scrollbar-hide snap-x snap-mandatory pb-2">
        {banners.map((banner, index) => (
          <div
            key={banner.id}
            className={cn(
              "snap-start shrink-0 w-[85%] h-32 rounded-2xl flex items-start justify-between p-4 text-left border border-border relative overflow-hidden",
              banner.gradient,
              "animate-fade-in"
            )}
            style={{ animationDelay: `${index * 100}ms` }}
          >
            <div className="flex flex-col justify-end h-full z-10">
              <h3 className="text-sm font-bold text-white mb-1 m-0">
                {banner.title}
              </h3>
              {banner.subtitle && (
                <p className="text-xs text-white/90 m-0">{banner.subtitle}</p>
              )}
            </div>
            {banner.animationUrl && (
              <div className="absolute right-2 top-1/2 -translate-y-1/2 w-20 h-20 opacity-40">
                <Lottie
                  animationData={banner.animationUrl}
                  loop={true}
                  autoplay={true}
                  style={{ width: "100%", height: "100%" }}
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
