import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ArrowRight, Shield, Gift, MapPin } from "lucide-react";
import escrowImage from "@/assets/escrow-illustration.png";

interface Banner {
  id: string;
  title: string;
  subtitle?: string;
  gradient: string;
  buttonText: string;
  image?: string;
  badge?: string;
}

const banners: Banner[] = [
  {
    id: "1",
    title: "Need a Hand Today?",
    subtitle: "Post a task and get bids in minutes.",
    gradient: "gradient-primary",
    buttonText: "Post Task",
  },
  {
    id: "2",
    title: "Verified Taskers Near You",
    subtitle: "Johannesburg • Pretoria • Durban • Cape Town",
    gradient: "gradient-secondary",
    buttonText: "Find Taskers",
  },
  {
    id: "3",
    title: "Refer & Earn R50",
    subtitle: "Invite friends and get rewards.",
    gradient: "gradient-tertiary",
    buttonText: "Share Now",
  },
  {
    id: "4",
    title: "TradeSafe Escrow",
    subtitle: "We've got your back — your payment is safe.",
    gradient: "gradient-quaternary",
    buttonText: "Learn More",
    image: escrowImage,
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
              "snap-start shrink-0 w-[85%] rounded-2xl flex items-stretch justify-between p-5 text-left border border-border relative overflow-hidden group shadow-sm hover:shadow-md transition-shadow",
              banner.gradient,
              "animate-fade-in"
            )}
            style={{ animationDelay: `${index * 100}ms` }}
          >
            <div className="flex flex-col justify-between flex-1 z-10 pr-4">
              <div>
                <h3 className="text-base font-bold text-primary-foreground mb-2 m-0 leading-tight">
                  {banner.title}
                </h3>
                {banner.subtitle && (
                  <p className="text-xs text-primary-foreground/90 m-0 mb-3 leading-relaxed">
                    {banner.subtitle}
                  </p>
                )}
              </div>
              <Button 
                size="sm"
                className="bg-background text-foreground hover:bg-background/90 shadow-md w-fit font-semibold"
              >
                {banner.buttonText}
                <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
            {banner.image && (
              <div className="flex items-center justify-center w-28 shrink-0 group-hover:scale-105 transition-transform duration-300">
                <img 
                  src={banner.image} 
                  alt={banner.title}
                  className="h-full w-full object-contain drop-shadow-lg"
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
