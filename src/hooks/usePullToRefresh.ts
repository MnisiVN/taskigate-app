import { useEffect, useRef, useState } from "react";

interface UsePullToRefreshOptions {
  onRefresh: () => Promise<void> | void;
  threshold?: number;
  enabled?: boolean;
}

export const usePullToRefresh = ({ 
  onRefresh, 
  threshold = 80,
  enabled = true 
}: UsePullToRefreshOptions) => {
  const [isPulling, setIsPulling] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const touchStartY = useRef(0);
  const scrollableRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!enabled) return;

    const container = scrollableRef.current;
    if (!container) return;

    const handleTouchStart = (e: TouchEvent) => {
      // Only track touch start if we're at the very top
      if (container.scrollTop <= 0) {
        touchStartY.current = e.touches[0].clientY;
      } else {
        // Reset to prevent accidental triggers
        touchStartY.current = 0;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      // Only allow pull-to-refresh if we started at the top AND are still at the top
      if (isRefreshing || container.scrollTop > 0 || touchStartY.current === 0) return;

      const touchY = e.touches[0].clientY;
      const distance = touchY - touchStartY.current;

      // Only trigger if pulling down (positive distance) and at top
      if (distance > 0 && container.scrollTop <= 0) {
        setIsPulling(true);
        setPullDistance(Math.min(distance, threshold * 1.5));
        
        // Prevent default scroll when pulling
        if (distance > 10) {
          e.preventDefault();
        }
      } else {
        // Reset if scrolling up or not at top
        if (isPulling) {
          setIsPulling(false);
          setPullDistance(0);
        }
      }
    };

    const handleTouchEnd = async () => {
      if (!isPulling) return;

      if (pullDistance >= threshold) {
        setIsRefreshing(true);
        try {
          await onRefresh();
        } finally {
          setTimeout(() => {
            setIsRefreshing(false);
            setIsPulling(false);
            setPullDistance(0);
          }, 500);
        }
      } else {
        setIsPulling(false);
        setPullDistance(0);
      }
    };

    container.addEventListener('touchstart', handleTouchStart, { passive: true });
    container.addEventListener('touchmove', handleTouchMove, { passive: false });
    container.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchmove', handleTouchMove);
      container.removeEventListener('touchend', handleTouchEnd);
    };
  }, [enabled, onRefresh, threshold, isPulling, isRefreshing, pullDistance]);

  return {
    scrollableRef,
    isPulling: isPulling || isRefreshing,
    isRefreshing,
    pullDistance,
    threshold,
  };
};
