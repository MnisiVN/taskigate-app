import { cn } from "@/lib/utils";

type Tier = "buffalo" | "rhino" | "leopard" | "elephant" | "lion";

interface TierBadgeProps {
  tier: Tier;
  showLabel?: boolean;
  size?: "sm" | "md" | "lg";
}

const tierConfig = {
  buffalo: { label: "Buffalo", emoji: "🐃", color: "bg-tier-buffalo" },
  rhino: { label: "Rhino", emoji: "🦏", color: "bg-tier-rhino" },
  leopard: { label: "Leopard", emoji: "🐆", color: "bg-tier-leopard" },
  elephant: { label: "Elephant", emoji: "🐘", color: "bg-tier-elephant" },
  lion: { label: "Lion", emoji: "🦁", color: "bg-tier-lion" },
};

export const TierBadge = ({ tier, showLabel = true, size = "md" }: TierBadgeProps) => {
  const config = tierConfig[tier];
  
  // Handle invalid tier gracefully
  if (!config) {
    console.warn(`Invalid tier: ${tier}. Using buffalo as fallback.`);
    return null;
  }
  
  const sizeClasses = {
    sm: "h-6 px-2 text-xs",
    md: "h-8 px-3 text-sm",
    lg: "h-10 px-4 text-base",
  };

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full text-white font-semibold",
        config.color,
        sizeClasses[size]
      )}
    >
      <span>{config.emoji}</span>
      {showLabel && <span>{config.label}</span>}
    </div>
  );
};
