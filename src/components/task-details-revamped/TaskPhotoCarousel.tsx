import { useState, useCallback, useEffect } from "react";
import { getCategoryImage } from "@/lib/categoryImages";
import useEmblaCarousel from "embla-carousel-react";
import { cn } from "@/lib/utils";
import { ImageIcon } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";

interface TaskPhotoCarouselProps {
  photos: string[];
  categorySlug?: string;
  onPhotoClick?: (url: string) => void;
}

export const TaskPhotoCarousel = ({
  photos,
  categorySlug,
  onPhotoClick,
}: TaskPhotoCarouselProps) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const isMobile = useIsMobile();
  
  // Use category placeholder if no photos
  const displayPhotos = photos.length > 0 
    ? photos 
    : [getCategoryImage(categorySlug)];

  const [emblaRef, emblaApi] = useEmblaCarousel({ 
    loop: false,
    align: "start",
  });

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on("select", onSelect);
    return () => {
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi, onSelect]);

  const scrollTo = useCallback((index: number) => {
    if (emblaApi) emblaApi.scrollTo(index);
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

  // Mobile: Keep carousel
  return (
    <div className="relative w-full bg-muted">
      {/* Carousel */}
      <div className="overflow-hidden" ref={emblaRef}>
        <div className="flex">
          {displayPhotos.map((photo, index) => (
            <div 
              key={index} 
              className="flex-[0_0_100%] min-w-0"
              onClick={() => onPhotoClick?.(photo)}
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

      {/* Dot Indicators */}
      {displayPhotos.length > 1 && (
        <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-2">
          {displayPhotos.map((_, index) => (
            <button
              key={index}
              onClick={() => scrollTo(index)}
              className={cn(
                "w-2 h-2 rounded-full transition-all duration-200",
                index === selectedIndex
                  ? "bg-primary w-6"
                  : "bg-foreground/30 hover:bg-foreground/50"
              )}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
};
