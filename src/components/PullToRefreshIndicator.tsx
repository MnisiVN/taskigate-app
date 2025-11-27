import { Loader2 } from "lucide-react";

interface PullToRefreshIndicatorProps {
  isPulling: boolean;
  isRefreshing: boolean;
  pullDistance: number;
  threshold: number;
}

export const PullToRefreshIndicator = ({
  isPulling,
  isRefreshing,
  pullDistance,
  threshold,
}: PullToRefreshIndicatorProps) => {
  if (!isPulling && !isRefreshing) return null;

  const opacity = Math.min(pullDistance / threshold, 1);
  const rotation = isRefreshing ? 0 : (pullDistance / threshold) * 360;

  return (
    <div 
      className="absolute top-0 left-0 right-0 flex justify-center items-center z-30 pointer-events-none"
      style={{
        transform: `translateY(${isRefreshing ? '48px' : `${Math.min(pullDistance, threshold)}px`})`,
        opacity: isRefreshing ? 1 : opacity,
        transition: isRefreshing ? 'transform 0.3s ease-out' : 'none',
      }}
    >
      <div className="bg-background/95 backdrop-blur-sm rounded-full p-3 shadow-lg border border-border">
        <Loader2 
          className={`w-5 h-5 text-primary ${isRefreshing ? 'animate-spin' : ''}`}
          style={{
            transform: isRefreshing ? undefined : `rotate(${rotation}deg)`,
          }}
        />
      </div>
    </div>
  );
};
