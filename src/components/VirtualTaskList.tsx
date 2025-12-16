import { useState, useRef, useEffect, memo, useCallback } from 'react';
import { useDynamicVirtualScroll } from '@/hooks/useVirtualScroll';
import { Loader2 } from 'lucide-react';

interface VirtualTaskListProps<T> {
  items: T[];
  renderItem: (item: T, index: number) => React.ReactNode;
  estimatedItemHeight?: number;
  onLoadMore?: () => void;
  hasMore?: boolean;
  isLoading?: boolean;
  className?: string;
  emptyState?: React.ReactNode;
  loadingState?: React.ReactNode;
  keyExtractor: (item: T, index: number) => string;
}

function VirtualTaskListInner<T>({
  items,
  renderItem,
  estimatedItemHeight = 180,
  onLoadMore,
  hasMore = false,
  isLoading = false,
  className = '',
  emptyState,
  loadingState,
  keyExtractor,
}: VirtualTaskListProps<T>) {
  const loadMoreRef = useRef<HTMLDivElement>(null);

  const {
    virtualItems,
    totalHeight,
    containerRef,
  } = useDynamicVirtualScroll(items, {
    estimatedItemHeight,
    overscan: 3,
  });

  // Intersection observer for infinite scroll
  useEffect(() => {
    if (!loadMoreRef.current || !hasMore || isLoading || !onLoadMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          onLoadMore();
        }
      },
      { threshold: 0.1, root: containerRef.current }
    );

    observer.observe(loadMoreRef.current);
    return () => observer.disconnect();
  }, [hasMore, isLoading, onLoadMore]);

  // Show loading state for initial load
  if (isLoading && items.length === 0) {
    return <div className={className}>{loadingState}</div>;
  }

  // Show empty state
  if (!isLoading && items.length === 0) {
    return <div className={className}>{emptyState}</div>;
  }

  return (
    <div
      ref={containerRef}
      className={`relative overflow-auto ${className}`}
      style={{ height: '100%' }}
    >
      {/* Spacer for total scroll height */}
      <div style={{ height: totalHeight, position: 'relative' }}>
        {virtualItems.map(({ item, index, measureRef, style }) => (
          <div
            key={keyExtractor(item, index)}
            ref={measureRef}
            style={style}
            className="px-3 pb-3"
          >
            {renderItem(item, index)}
          </div>
        ))}
      </div>

      {/* Load more trigger */}
      <div
        ref={loadMoreRef}
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: 100,
          pointerEvents: 'none',
        }}
      />

      {/* Loading indicator for more items */}
      {hasMore && (
        <div className="py-6 text-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto" />
        </div>
      )}

      {/* End of list indicator */}
      {!hasMore && items.length > 0 && (
        <div className="py-6 text-center">
          <p className="text-sm text-muted-foreground">No more tasks</p>
        </div>
      )}
    </div>
  );
}

// Memoized wrapper component
export const VirtualTaskList = memo(VirtualTaskListInner) as typeof VirtualTaskListInner;

// Simplified hook-based virtual scrolling for integration with existing layouts
interface UseVirtualListOptions {
  itemCount: number;
  estimatedItemHeight?: number;
  overscan?: number;
}

export function useVirtualList(options: UseVirtualListOptions) {
  const { itemCount, estimatedItemHeight = 180, overscan = 5 } = options;
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [containerHeight, setContainerHeight] = useState(
    typeof window !== 'undefined' ? window.innerHeight : 800
  );

  useEffect(() => {
    const handleScroll = () => {
      if (typeof window !== 'undefined') {
        setScrollTop(window.scrollY);
      }
    };

    const handleResize = () => {
      if (typeof window !== 'undefined') {
        setContainerHeight(window.innerHeight);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    
    handleScroll();
    handleResize();

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Calculate visible range
  const startIndex = Math.max(0, Math.floor(scrollTop / estimatedItemHeight) - overscan);
  const endIndex = Math.min(
    itemCount - 1,
    Math.ceil((scrollTop + containerHeight) / estimatedItemHeight) + overscan
  );

  const visibleRange = {
    start: startIndex,
    end: endIndex,
  };

  const getVirtualItems = useCallback(
    <T,>(items: T[]) => {
      return items.slice(visibleRange.start, visibleRange.end + 1).map((item, i) => ({
        item,
        index: visibleRange.start + i,
        offsetTop: (visibleRange.start + i) * estimatedItemHeight,
      }));
    },
    [visibleRange.start, visibleRange.end, estimatedItemHeight]
  );

  const totalHeight = itemCount * estimatedItemHeight;

  return {
    containerRef,
    visibleRange,
    getVirtualItems,
    totalHeight,
    isVirtualized: itemCount > 50, // Only virtualize large lists
  };
}
