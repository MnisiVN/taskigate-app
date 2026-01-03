import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Shield, Gift, MapPin, Sparkles, CheckCircle2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import tradesafeLogo from "@/assets/tradesafe-logo-full.svg";
import handymanImage from "@/assets/banner-handyman.jpg";
import verifiedTaskersImage from "@/assets/banner-verified-taskers.jpg";
import rewardsImage from "@/assets/banner-rewards-sa.jpg";
import escrowIllustration from "@/assets/escrow-illustration.png";
import epsLogo from "@/assets/eps-logo-white.svg";

interface Banner {
  id: string;
  title: string;
  subtitle?: string;
  bgColor: string;
  textColor: string;
  buttonText: string;
  image: string;
  badge?: string;
  badgeColor?: string;
  steps?: string[];
  stepsLayout?: boolean;
  route?: string;
}

export const BannerCarousel = () => {
  const navigate = useNavigate();
  const { profile } = useAuth();

  // Dynamic banners based on user data
  const banners: Banner[] = [
    {
      id: "1",
      title: "Need a Hand Today?",
      subtitle: "Post a task and get bids in minutes. Quick. Easy. Reliable.",
      bgColor: "bg-gradient-to-br from-primary/90 to-primary",
      textColor: "text-primary-foreground",
      buttonText: "Post Task",
      image: handymanImage,
      badge: "Get Help Fast",
      badgeColor: "bg-primary-foreground/20 text-primary-foreground border-primary-foreground/30",
      route: "/post-task-options"
    },
    {
      id: "2",
      title: "Verified Taskers Near You",
      subtitle: profile?.location ? `Background checked professionals in ${profile.location}` : "Background checked professionals in all major cities",
      bgColor: "bg-gradient-to-br from-primary to-primary/80",
      textColor: "text-primary-foreground",
      buttonText: "Find Taskers",
      image: verifiedTaskersImage,
      badge: "✓ ID Verified",
      badgeColor: "bg-primary-foreground/20 text-primary-foreground border-primary-foreground/30",
      route: "/discover"
    },
    {
      id: "3",
      title: "Refer & Earn R50!",
      subtitle: "Invite friends and get rewards. Everyone wins! 🎁",
      bgColor: "bg-gradient-to-br from-success to-success/80",
      textColor: "text-success-foreground",
      buttonText: "Share Now",
      image: rewardsImage,
      badge: "R50 BONUS",
      badgeColor: "bg-warning text-warning-foreground border-warning",
      route: "/referrals"
    },
    {
      id: "4",
      title: "TradeSafe Escrow",
      subtitle: "We've got your back — your payment is protected.",
      bgColor: "bg-destructive",
      textColor: "text-destructive-foreground",
      buttonText: "Learn More",
      image: tradesafeLogo,
      badge: "100% Secure",
      badgeColor: "bg-destructive-foreground/20 text-destructive-foreground border-destructive-foreground/30",
      route: "/support"
    },
    {
      id: "5",
      title: "Get it done with confidence",
      subtitle: "Pay with TradeSafe and get what you paid for, every time.",
      bgColor: "bg-destructive",
      textColor: "text-destructive-foreground",
      buttonText: "Learn More",
      image: escrowIllustration,
      badge: "Protected",
      badgeColor: "bg-destructive-foreground/20 text-destructive-foreground border-destructive-foreground/30",
      stepsLayout: true,
      steps: [
        "Pay securely with TradeSafe",
        "Confirm that your task was completed",
        "We release the funds"
      ],
      route: "/support"
    },
  ];

  const handleBannerClick = (banner: Banner) => {
    if (banner.id === "2") {
      // "Find Taskers" banner - navigate with user's location
      navigate("/browse-taskers", { state: { location: profile?.location } });
    } else if (banner.route) {
      navigate(banner.route);
    }
  };

  return (
    <div className="relative">
      <div className="flex gap-3 overflow-x-auto scrollbar-hide snap-x snap-mandatory pb-2">
        {banners.map((banner, index) => (
          <div
            key={banner.id}
            className={cn(
              "snap-start shrink-0 w-[85%] sm:w-[45%] lg:w-[320px] xl:w-[360px] rounded-2xl flex items-stretch relative overflow-hidden group shadow-card hover:shadow-elevated transition-smooth active:scale-[0.98] min-h-[107px]",
              banner.bgColor,
              banner.textColor,
              "animate-fade-in"
            )}
            style={{ animationDelay: `${index * 100}ms` }}
          >
            {/* Text Content */}
            {banner.stepsLayout && banner.steps ? (
              <div className="flex flex-col justify-between w-full z-10 p-3 relative">
                {/* EPS Logo in top right */}
                <img 
                  src={epsLogo} 
                  alt="EPS" 
                  className="absolute top-0.5 right-2 h-20 w-auto opacity-90"
                />
                <div>
                  {banner.badge && (
                    <Badge 
                      variant="outline" 
                      className={cn(
                        "mb-1.5 font-bold text-[8px] px-1.5 py-0.5 border w-fit",
                        banner.badgeColor
                      )}
                    >
                      {banner.badge}
                    </Badge>
                  )}
                  <h3 className="text-sm font-black mb-1 leading-tight drop-shadow-sm">
                    {banner.title}
                  </h3>
                  {banner.subtitle && (
                    <p className="text-[8px] opacity-90 leading-snug mb-2">
                      {banner.subtitle}
                    </p>
                  )}
                  {/* Steps horizontally */}
                  <div className="flex items-center gap-2 mb-2">
                    {banner.steps.map((step, idx) => (
                      <div key={idx} className="flex items-center gap-1">
                      <div className="shrink-0 w-4 h-4 rounded-full bg-destructive-foreground text-destructive flex items-center justify-center text-[9px] font-bold">
                          {idx + 1}
                        </div>
                        <p className="text-[8px] leading-tight opacity-95">
                          {step}
                        </p>
                        {idx < banner.steps.length - 1 && (
                          <ArrowRight className="w-3 h-3 mx-0.5 opacity-60" />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
                <Button 
                  size="sm"
                  onClick={() => handleBannerClick(banner)}
                  className="bg-background text-foreground hover:bg-background/90 shadow-lg w-fit font-bold px-2.5 py-1 rounded-full text-[11px] h-auto"
                >
                  {banner.buttonText}
                  <ArrowRight className="w-3.5 h-3.5 ml-1" />
                </Button>
              </div>
            ) : (
              <>
                <div className="flex flex-col justify-between flex-1 z-10 p-3 pr-1.5">
                  <div>
                    {banner.badge && (
                      <Badge 
                        variant="outline" 
                        className={cn(
                          "mb-1.5 font-bold text-[8px] px-1.5 py-0.5 border",
                          banner.badgeColor
                        )}
                      >
                        {banner.badge}
                      </Badge>
                    )}
                    <h3 className="text-sm font-black mb-1 leading-tight drop-shadow-sm">
                      {banner.title}
                    </h3>
                    {banner.subtitle && (
                      <p className="text-[10px] opacity-95 leading-snug">
                        {banner.subtitle}
                      </p>
                    )}
                  </div>
                  <Button 
                    size="sm"
                    onClick={() => handleBannerClick(banner)}
                    className="bg-background text-foreground hover:bg-background/90 shadow-lg w-fit font-bold mt-2 px-2.5 py-1 rounded-full text-[11px] h-auto"
                  >
                    {banner.buttonText}
                    <ArrowRight className="w-3.5 h-3.5 ml-1" />
                  </Button>
                </div>
                
                {/* Image - Right Side */}
                <div className={cn(
                  "relative w-[45%] flex items-center justify-center overflow-hidden",
                  banner.id === "4" ? "bg-white" : ""
                )}>
                  <img 
                    src={banner.image} 
                    alt={banner.title}
                    className={cn(
                      "absolute inset-0 w-full h-full transition-transform duration-500",
                      banner.id === "4" 
                        ? "object-contain scale-90 group-hover:scale-95" 
                        : "object-cover group-hover:scale-110"
                    )}
                  />
                  {banner.id !== "4" && (
                    <div className="absolute inset-0 bg-gradient-to-l from-transparent via-transparent to-current opacity-40" />
                  )}
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
