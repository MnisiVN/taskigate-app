import { useState, useEffect, useRef, useCallback, useMemo } from 'react';

interface UseWindowVirtualScrollOptions {
  itemCount: number;
  estimatedItemHeight: number;
  overscan?: number;
  containerOffset?: number; // Offset from top of page (e.g., header height)
}

export function useWindowVirtualScroll(options: UseWindowVirtualScrollOptions) {
  const { itemCount, estimatedItemHeight, overscan = 5, containerOffset = 0 } = options;
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(
    typeof window !== 'undefined' ? window.innerHeight : 800
  );

  // Track scroll position
  useEffect(() => {
    let ticking = false;
    
    const handleScroll = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          const containerTop = containerRef.current?.getBoundingClientRect().top ?? 0;
          const scrollPosition = Math.max(0, -containerTop + containerOffset);
          setScrollTop(scrollPosition);
          ticking = false;
        });
        ticking = true;
      }
    };

    const handleResize = () => {
      setViewportHeight(window.innerHeight);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    
    // Initial calculation
    handleScroll();
    handleResize();

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
    };
  }, [containerOffset]);

  // Calculate visible range
  const visibleRange = useMemo(() => {
    const startIndex = Math.max(0, Math.floor(scrollTop / estimatedItemHeight) - overscan);
    const endIndex = Math.min(
      itemCount - 1,
      Math.ceil((scrollTop + viewportHeight) / estimatedItemHeight) + overscan
    );
    return { start: startIndex, end: endIndex };
  }, [scrollTop, viewportHeight, estimatedItemHeight, overscan, itemCount]);

  const totalHeight = itemCount * estimatedItemHeight;

  // Helper to get items that should be rendered
  const getVirtualItems = useCallback(
    <T,>(items: T[]): Array<{ item: T; index: number; style: React.CSSProperties }> => {
      if (items.length <= 50) {
        // Don't virtualize small lists
        return items.map((item, index) => ({
          item,
          index,
          style: {},
        }));
      }

      const result: Array<{ item: T; index: number; style: React.CSSProperties }> = [];
      for (let i = visibleRange.start; i <= Math.min(visibleRange.end, items.length - 1); i++) {
        result.push({
          item: items[i],
          index: i,
          style: {
            position: 'absolute',
            top: i * estimatedItemHeight,
            left: 0,
            right: 0,
            width: '100%',
          },
        });
      }
      return result;
    },
    [visibleRange.start, visibleRange.end, estimatedItemHeight]
  );

  const shouldVirtualize = itemCount > 100;

  return {
    containerRef,
    visibleRange,
    getVirtualItems,
    totalHeight,
    shouldVirtualize,
  };
}

// Dynamic height measurement version
interface MeasuredItem {
  index: number;
  height: number;
  offset: number;
}

interface UseDynamicVirtualScrollOptions {
  estimatedItemHeight: number;
  overscan?: number;
}

export function useDynamicVirtualScroll<T>(
  items: T[],
  options: UseDynamicVirtualScrollOptions
) {
  const { estimatedItemHeight, overscan = 3 } = options;
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [containerHeight, setContainerHeight] = useState(800);
  const measuredHeights = useRef<Map<number, number>>(new Map());
  const [, forceUpdate] = useState({});

  // Get measured or estimated height for an item
  const getItemHeight = useCallback(
    (index: number) => {
      return measuredHeights.current.get(index) ?? estimatedItemHeight;
    },
    [estimatedItemHeight]
  );

  // Calculate offset for an item
  const getItemOffset = useCallback(
    (index: number) => {
      let offset = 0;
      for (let i = 0; i < index; i++) {
        offset += getItemHeight(i);
      }
      return offset;
    },
    [getItemHeight]
  );

  // Measure item callback
  const measureItem = useCallback((index: number, height: number) => {
    const currentHeight = measuredHeights.current.get(index);
    if (currentHeight !== height && height > 0) {
      measuredHeights.current.set(index, height);
      forceUpdate({});
    }
  }, []);

  // Update container height
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const updateHeight = () => {
      setContainerHeight(container.clientHeight || window.innerHeight);
    };

    updateHeight();
    const resizeObserver = new ResizeObserver(updateHeight);
    resizeObserver.observe(container);

    return () => resizeObserver.disconnect();
  }, []);

  // Handle scroll
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          setScrollTop(container.scrollTop);
          ticking = false;
        });
        ticking = true;
      }
    };

    container.addEventListener('scroll', handleScroll, { passive: true });
    return () => container.removeEventListener('scroll', handleScroll);
  }, []);

  // Calculate total height
  const totalHeight = useMemo(() => {
    let height = 0;
    for (let i = 0; i < items.length; i++) {
      height += getItemHeight(i);
    }
    return height;
  }, [items.length, getItemHeight]);

  // Calculate visible items
  const virtualItems = useMemo(() => {
    if (items.length <= 30) {
      // Don't virtualize small lists
      return items.map((item, index) => ({
        item,
        index,
        measureRef: () => {},
        style: {} as React.CSSProperties,
      }));
    }

    const result: Array<{
      item: T;
      index: number;
      measureRef: (el: HTMLElement | null) => void;
      style: React.CSSProperties;
    }> = [];

    // Find start index
    let startIndex = 0;
    let offset = 0;
    for (let i = 0; i < items.length; i++) {
      const height = getItemHeight(i);
      if (offset + height > scrollTop) {
        startIndex = Math.max(0, i - overscan);
        break;
      }
      offset += height;
    }

    // Find end index
    let endOffset = getItemOffset(startIndex);
    let endIndex = startIndex;
    for (let i = startIndex; i < items.length; i++) {
      if (endOffset > scrollTop + containerHeight + estimatedItemHeight * overscan) {
        break;
      }
      endOffset += getItemHeight(i);
      endIndex = i;
    }

    // Create virtual items
    for (let i = startIndex; i <= endIndex && i < items.length; i++) {
      const itemOffset = getItemOffset(i);
      result.push({
        item: items[i],
        index: i,
        measureRef: (el: HTMLElement | null) => {
          if (el) {
            measureItem(i, el.offsetHeight);
          }
        },
        style: {
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          transform: `translateY(${itemOffset}px)`,
        },
      });
    }

    return result;
  }, [items, scrollTop, containerHeight, overscan, getItemHeight, getItemOffset, measureItem, estimatedItemHeight]);

  return {
    virtualItems,
    totalHeight,
    containerRef,
    measureItem,
    shouldVirtualize: items.length > 30,
  };
}
