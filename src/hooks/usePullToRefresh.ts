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
  const wasAtTop = useRef(false);
  const scrollableRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!enabled) return;

    const container = scrollableRef.current;
    if (!container) return;

    // Check if at top - handles both container scroll and window scroll
    const isAtTop = () => {
      const containerScrollTop = container.scrollTop;
      const windowScrollTop = window.scrollY || document.documentElement.scrollTop;
      return containerScrollTop <= 0 && windowScrollTop <= 0;
    };

    const handleTouchStart = (e: TouchEvent) => {
      // Only track touch start if we're at the very top
      if (isAtTop()) {
        touchStartY.current = e.touches[0].clientY;
        wasAtTop.current = true;
      } else {
        // Reset to prevent accidental triggers
        touchStartY.current = 0;
        wasAtTop.current = false;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      // Only allow pull-to-refresh if we started at the top AND are still at the top
      if (isRefreshing || !wasAtTop.current || touchStartY.current === 0) return;
      
      // If user has scrolled away from top, cancel pull-to-refresh
      if (!isAtTop()) {
        if (isPulling) {
          setIsPulling(false);
          setPullDistance(0);
        }
        return;
      }

      const touchY = e.touches[0].clientY;
      const distance = touchY - touchStartY.current;

      // Only trigger if pulling down (positive distance) and at top
      if (distance > 0) {
        setIsPulling(true);
        setPullDistance(Math.min(distance, threshold * 1.5));
        
        // Prevent default scroll when pulling
        if (distance > 10) {
          e.preventDefault();
        }
      } else {
        // Reset if scrolling up
        if (isPulling) {
          setIsPulling(false);
          setPullDistance(0);
        }
      }
    };

    const handleTouchEnd = async () => {
      if (!isPulling) {
        wasAtTop.current = false;
        return;
      }

      if (pullDistance >= threshold) {
        setIsRefreshing(true);
        try {
          await onRefresh();
        } finally {
          setTimeout(() => {
            setIsRefreshing(false);
            setIsPulling(false);
            setPullDistance(0);
            wasAtTop.current = false;
          }, 500);
        }
      } else {
        setIsPulling(false);
        setPullDistance(0);
        wasAtTop.current = false;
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
