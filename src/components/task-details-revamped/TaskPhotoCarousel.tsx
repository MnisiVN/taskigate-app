import { useState, useCallback, useEffect } from "react";
import { getCategoryImage } from "@/lib/categoryImages";
import useEmblaCarousel from "embla-carousel-react";
import { cn } from "@/lib/utils";
import { ImageIcon, ChevronLeft, ChevronRight, Expand, LayoutGrid } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";

interface TaskPhotoCarouselProps {
  photos: string[];
  categorySlug?: string;
  onPhotoClick?: (url: string) => void;
  onOpenFullscreen?: (index: number) => void;
  onOpenGrid?: () => void;
}

export const TaskPhotoCarousel = ({
  photos,
  categorySlug,
  onPhotoClick,
  onOpenFullscreen,
  onOpenGrid,
}: TaskPhotoCarouselProps) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);
  const isMobile = useIsMobile();
  
  // Always show category image first, then user photos
  const categoryImage = getCategoryImage(categorySlug);
  const displayPhotos = [categoryImage, ...photos];

  const [emblaRef, emblaApi] = useEmblaCarousel({ 
    loop: false,
    align: "start",
  });

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
    setCanScrollPrev(emblaApi.canScrollPrev());
    setCanScrollNext(emblaApi.canScrollNext());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on("select", onSelect);
    emblaApi.on("reInit", onSelect);
    return () => {
      emblaApi.off("select", onSelect);
      emblaApi.off("reInit", onSelect);
    };
  }, [emblaApi, onSelect]);

  const scrollTo = useCallback((index: number) => {
    if (emblaApi) emblaApi.scrollTo(index);
  }, [emblaApi]);

  const scrollPrev = useCallback(() => {
    if (emblaApi) emblaApi.scrollPrev();
  }, [emblaApi]);

  const scrollNext = useCallback(() => {
    if (emblaApi) emblaApi.scrollNext();
  }, [emblaApi]);

  // Desktop: Show 3-image grid row
  if (!isMobile) {
    // Pad to 3 slots
    const slots = [...displayPhotos.slice(0, 3)];
    while (slots.length < 3) {
      slots.push(null);
    }

    return (
      <div className="w-full bg-card">
        <div className="grid grid-cols-3 gap-2 p-3">
          {slots.map((photo, index) => (
            <div 
              key={index} 
              className="aspect-[4/3] w-full rounded-lg overflow-hidden"
              onClick={() => photo && onPhotoClick?.(photo)}
            >
              {photo ? (
                <img
                  src={photo}
                  alt={`Task photo ${index + 1}`}
                  className="w-full h-full object-cover cursor-pointer hover:scale-105 transition-transform"
                />
              ) : (
                <div className="w-full h-full bg-muted/30 flex items-center justify-center border border-dashed border-border/40 rounded-lg">
                  <ImageIcon className="h-8 w-8 text-muted-foreground/30" />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Mobile: Keep carousel with controls
  return (
    <div className="relative w-full bg-muted">
      {/* Carousel */}
      <div className="overflow-hidden" ref={emblaRef}>
        <div className="flex">
          {displayPhotos.map((photo, index) => (
            <div 
              key={index} 
              className="flex-[0_0_100%] min-w-0"
              onClick={() => photos.length > 0 && onPhotoClick?.(photo)}
            >
              <div className="aspect-[16/9] w-full">
                <img
                  src={photo}
                  alt={`Task photo ${index + 1}`}
                  className="w-full h-full object-cover cursor-pointer"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Left Arrow */}
      {displayPhotos.length > 1 && canScrollPrev && (
        <button
          onClick={(e) => { e.stopPropagation(); scrollPrev(); }}
          className="absolute left-3 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-black/60 backdrop-blur-sm flex items-center justify-center text-white hover:scale-110 transition-transform"
          aria-label="Previous image"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
      )}

      {/* Right Arrow */}
      {displayPhotos.length > 1 && canScrollNext && (
        <button
          onClick={(e) => { e.stopPropagation(); scrollNext(); }}
          className="absolute right-3 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-black/60 backdrop-blur-sm flex items-center justify-center text-white hover:scale-110 transition-transform"
          aria-label="Next image"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      )}

      {/* Image Count Label - Bottom Left */}
      {displayPhotos.length > 1 && (
        <div className="absolute bottom-3 left-3 bg-black/60 backdrop-blur-sm text-white text-xs font-medium px-2 py-0.5 rounded">
          {selectedIndex + 1} / {displayPhotos.length}
        </div>
      )}

      {/* Fullscreen Button - Top Right (only show if actual photos exist) */}
      {photos.length > 0 && (
        <button
          onClick={(e) => { e.stopPropagation(); onOpenFullscreen?.(selectedIndex); }}
          className="absolute top-6 right-4 h-8 w-8 rounded-full bg-black/60 backdrop-blur-sm flex items-center justify-center text-white hover:scale-110 transition-transform"
          aria-label="Open fullscreen"
        >
          <Expand className="w-4 h-4" />
        </button>
      )}

      {/* Grid Button - Bottom Right */}
      {displayPhotos.length > 1 && (
        <button
          onClick={(e) => { e.stopPropagation(); onOpenGrid?.(); }}
          className="absolute bottom-2.5 right-3 h-8 w-8 rounded-full bg-black/60 backdrop-blur-sm flex items-center justify-center text-white hover:scale-110 transition-transform"
          aria-label="View as grid"
        >
          <LayoutGrid className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};