import { useState, useCallback, useEffect } from "react";
import { X, ChevronLeft, ChevronRight, LayoutGrid } from "lucide-react";
import useEmblaCarousel from "embla-carousel-react";

interface FullscreenPhotoGalleryProps {
  open: boolean;
  onClose: () => void;
  photos: string[];
  initialIndex?: number;
  initialView?: "fullscreen" | "grid";
}

export function FullscreenPhotoGallery({
  open,
  onClose,
  photos,
  initialIndex = 0,
  initialView = "fullscreen",
}: FullscreenPhotoGalleryProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [view, setView] = useState<"fullscreen" | "grid">(initialView);

  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: false,
    startIndex: initialIndex,
  });

  // Sync embla with currentIndex
  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setCurrentIndex(emblaApi.selectedScrollSnap());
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

  // Reset index and embla when opening
  useEffect(() => {
    if (open) {
      setCurrentIndex(initialIndex);
      setView(initialView);
      // Scroll embla to initial index when view changes back to fullscreen
      if (emblaApi && initialView === "fullscreen") {
        emblaApi.scrollTo(initialIndex, true);
      }
    }
  }, [open, initialIndex, initialView, emblaApi]);

  // Scroll to index when switching from grid to fullscreen
  useEffect(() => {
    if (view === "fullscreen" && emblaApi) {
      emblaApi.scrollTo(currentIndex, true);
    }
  }, [view, emblaApi, currentIndex]);

  // Handle keyboard navigation
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowLeft" && view === "fullscreen") {
        emblaApi?.scrollPrev();
      } else if (e.key === "ArrowRight" && view === "fullscreen") {
        emblaApi?.scrollNext();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, view, emblaApi, onClose]);

  // Prevent body scroll when open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const handleGridImageClick = (index: number) => {
    setCurrentIndex(index);
    setView("fullscreen");
  };

  const canScrollPrev = currentIndex > 0;
  const canScrollNext = currentIndex < photos.length - 1;

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-black">
      {/* Close Button - Top Left */}
      <button
        onClick={onClose}
        className="absolute top-4 left-4 z-10 p-2 text-white hover:scale-110 transition-transform"
        aria-label="Close gallery"
      >
        <X className="w-7 h-7" strokeWidth={2.5} />
      </button>

      {view === "fullscreen" ? (
        <>
          {/* Swipeable Image Carousel */}
          <div className="h-full flex items-center" ref={emblaRef}>
            <div className="flex h-full">
              {photos.map((photo, index) => (
                <div
                  key={index}
                  className="flex-[0_0_100%] min-w-0 flex items-center justify-center px-2 py-16"
                >
                  <img
                    src={photo}
                    alt={`Photo ${index + 1} of ${photos.length}`}
                    className="w-full h-full object-contain"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Left Arrow */}
          {canScrollPrev && (
            <button
              onClick={() => emblaApi?.scrollPrev()}
              className="absolute left-3 top-1/2 -translate-y-1/2 z-10 p-2 text-white hover:scale-110 transition-transform"
              aria-label="Previous image"
            >
              <ChevronLeft className="w-10 h-10" strokeWidth={3} />
            </button>
          )}

          {/* Right Arrow */}
          {canScrollNext && (
            <button
              onClick={() => emblaApi?.scrollNext()}
              className="absolute right-3 top-1/2 -translate-y-1/2 z-10 p-2 text-white hover:scale-110 transition-transform"
              aria-label="Next image"
            >
              <ChevronRight className="w-10 h-10" strokeWidth={3} />
            </button>
          )}

          {/* Counter - Bottom Left */}
          <div className="absolute bottom-6 left-4 z-10 text-white text-lg font-medium">
            {currentIndex + 1} / {photos.length}
          </div>

          {/* Grid Button - Bottom Right */}
          {photos.length > 1 && (
            <button
              onClick={() => setView("grid")}
              className="absolute bottom-6 right-4 z-10 p-2 text-white hover:scale-110 transition-transform"
              aria-label="View as grid"
            >
              <LayoutGrid className="w-7 h-7" />
            </button>
          )}
        </>
      ) : (
        /* Grid View */
        <div className="h-full overflow-y-auto pt-16 pb-8 px-2">
          <div className="grid grid-cols-2 gap-2">
            {photos.map((photo, index) => (
              <button
                key={index}
                onClick={() => handleGridImageClick(index)}
                className="aspect-[4/3] w-full overflow-hidden rounded-md focus:outline-none focus:ring-2 focus:ring-white/50"
              >
                <img
                  src={photo}
                  alt={`Photo ${index + 1}`}
                  className="w-full h-full object-cover hover:opacity-90 transition-opacity"
                />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
