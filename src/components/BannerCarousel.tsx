import { cn } from "@/lib/utils";
import { CheckCircle, MapPin } from "lucide-react";
import { LucideIcon } from "lucide-react";
import escrowIllustration from "@/assets/escrow-illustration.png";

interface Banner {
  id: string;
  title: string;
  subtitle?: string;
  gradient: string;
  emoji?: string;
  icons?: LucideIcon[];
  image?: string;
}

const banners: Banner[] = [
  {
    id: "1",
    title: "Need a Hand Today?",
    subtitle: "Post a task and get bids in minutes.",
    gradient: "gradient-primary",
    emoji: "👋",
  },
  {
    id: "2",
    title: "Verified Taskers Near You",
    subtitle: "Johannesburg • Pretoria • Durban • Cape Town",
    gradient: "gradient-secondary",
    icons: [MapPin],
  },
  {
    id: "3",
    title: "Refer & Earn R50",
    subtitle: "Invite friends and get rewards.",
    gradient: "gradient-tertiary",
    emoji: "💰",
  },
  {
    id: "4",
    title: "TradeSafe Escrow 🔒",
    subtitle: "We've got your back — your payment is safe.",
    gradient: "gradient-quaternary",
    image: escrowIllustration,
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
              "snap-start shrink-0 w-[85%] h-32 rounded-2xl flex items-start justify-between p-4 text-left border border-border relative overflow-hidden group",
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
            {banner.emoji && (
              <div className="absolute right-4 top-1/2 -translate-y-1/2 text-5xl opacity-20 group-hover:scale-110 group-hover:rotate-12 transition-all duration-300 animate-pulse">
                {banner.emoji}
              </div>
            )}
            {banner.icons && (
              <div className="absolute right-4 top-1/2 -translate-y-1/2 flex gap-2 group-hover:scale-110 transition-all duration-300">
                {banner.icons.map((Icon, idx) => (
                  <Icon 
                    key={idx} 
                    className="w-10 h-10 text-white animate-pulse" 
                    style={{ animationDelay: `${idx * 200}ms` }}
                  />
                ))}
              </div>
            )}
            {banner.image && (
              <div className="absolute right-4 top-1/2 -translate-y-1/2 group-hover:scale-110 transition-all duration-300">
                <img 
                  src={banner.image} 
                  alt="Security Illustration" 
                  className="h-24 w-24 object-contain"
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
