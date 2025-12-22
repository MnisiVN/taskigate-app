import { useState, useCallback, useEffect } from "react";
import { X, ChevronLeft, ChevronRight, LayoutGrid } from "lucide-react";
import { cn } from "@/lib/utils";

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

  // Reset index when opening
  useEffect(() => {
    if (open) {
      setCurrentIndex(initialIndex);
      setView(initialView);
    }
  }, [open, initialIndex, initialView]);

  // Handle keyboard navigation
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowLeft" && view === "fullscreen") {
        goToPrevious();
      } else if (e.key === "ArrowRight" && view === "fullscreen") {
        goToNext();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, view, currentIndex, photos.length]);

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

  const goToPrevious = useCallback(() => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : prev));
  }, []);

  const goToNext = useCallback(() => {
    setCurrentIndex((prev) => (prev < photos.length - 1 ? prev + 1 : prev));
  }, [photos.length]);

  const handleGridImageClick = (index: number) => {
    setCurrentIndex(index);
    setView("fullscreen");
  };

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
          {/* Main Image Container */}
          <div className="flex items-center justify-center h-full px-12">
            <img
              src={photos[currentIndex]}
              alt={`Photo ${currentIndex + 1} of ${photos.length}`}
              className="max-w-full max-h-full object-contain"
            />
          </div>

          {/* Left Arrow */}
          {currentIndex > 0 && (
            <button
              onClick={goToPrevious}
              className="absolute left-3 top-1/2 -translate-y-1/2 p-2 text-white hover:scale-110 transition-transform"
              aria-label="Previous image"
            >
              <ChevronLeft className="w-10 h-10" strokeWidth={3} />
            </button>
          )}

          {/* Right Arrow */}
          {currentIndex < photos.length - 1 && (
            <button
              onClick={goToNext}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-white hover:scale-110 transition-transform"
              aria-label="Next image"
            >
              <ChevronRight className="w-10 h-10" strokeWidth={3} />
            </button>
          )}

          {/* Counter - Bottom Left */}
          <div className="absolute bottom-6 left-4 text-white text-lg font-medium">
            {currentIndex + 1} / {photos.length}
          </div>

          {/* Grid Button - Bottom Right */}
          {photos.length > 1 && (
            <button
              onClick={() => setView("grid")}
              className="absolute bottom-6 right-4 p-2 text-white hover:scale-110 transition-transform"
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
