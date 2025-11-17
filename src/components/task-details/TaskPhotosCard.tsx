import { Image as ImageIcon } from "lucide-react";
import { useState } from "react";

interface TaskPhotosCardProps {
  photos: string[];
  onPhotoClick?: (photoUrl: string) => void;
  onShowAll?: () => void;
}

export const TaskPhotosCard = ({ photos, onPhotoClick, onShowAll }: TaskPhotosCardProps) => {
  if (!photos || photos.length === 0) return null;

  // LinkedIn-style layout
  const renderPhotos = () => {
    if (photos.length === 1) {
      return (
        <div 
          className="w-full aspect-[16/9] overflow-hidden cursor-pointer hover:opacity-90 transition-opacity"
          onClick={() => onPhotoClick?.(photos[0])}
        >
          <img 
            className="w-full h-full object-cover" 
            src={photos[0]} 
            alt="Task photo"
            loading="lazy"
          />
        </div>
      );
    }

    if (photos.length === 2) {
      return (
        <div className="grid grid-cols-2 gap-1">
          {photos.map((photo, idx) => (
            <div 
              key={idx} 
              className="aspect-square overflow-hidden cursor-pointer hover:opacity-90 transition-opacity"
              onClick={() => onPhotoClick?.(photo)}
            >
              <img 
                className="w-full h-full object-cover" 
                src={photo} 
                alt={`Task photo ${idx + 1}`}
                loading="lazy"
              />
            </div>
          ))}
        </div>
      );
    }

    if (photos.length === 3) {
      return (
        <div className="space-y-1">
          <div className="grid grid-cols-2 gap-1">
            {photos.slice(0, 2).map((photo, idx) => (
              <div 
                key={idx} 
                className="aspect-square overflow-hidden cursor-pointer hover:opacity-90 transition-opacity"
                onClick={() => onPhotoClick?.(photo)}
              >
                <img 
                  className="w-full h-full object-cover" 
                  src={photo} 
                  alt={`Task photo ${idx + 1}`}
                  loading="lazy"
                />
              </div>
            ))}
          </div>
          <div 
            className="w-full aspect-[2/1] overflow-hidden cursor-pointer hover:opacity-90 transition-opacity"
            onClick={() => onPhotoClick?.(photos[2])}
          >
            <img 
              className="w-full h-full object-cover" 
              src={photos[2]} 
              alt="Task photo 3"
              loading="lazy"
            />
          </div>
        </div>
      );
    }

    if (photos.length === 4) {
      return (
        <div className="grid grid-cols-2 gap-1">
          {photos.map((photo, idx) => (
            <div 
              key={idx} 
              className="aspect-square overflow-hidden cursor-pointer hover:opacity-90 transition-opacity"
              onClick={() => onPhotoClick?.(photo)}
            >
              <img 
                className="w-full h-full object-cover" 
                src={photo} 
                alt={`Task photo ${idx + 1}`}
                loading="lazy"
              />
            </div>
          ))}
        </div>
      );
    }

    // 5+ photos
    return (
      <div className="grid grid-cols-2 gap-1">
        {photos.slice(0, 3).map((photo, idx) => (
          <div 
            key={idx} 
            className="aspect-square overflow-hidden cursor-pointer hover:opacity-90 transition-opacity"
            onClick={() => onPhotoClick?.(photo)}
          >
            <img 
              className="w-full h-full object-cover" 
              src={photo} 
              alt={`Task photo ${idx + 1}`}
              loading="lazy"
            />
          </div>
        ))}
        <div 
          className="aspect-square overflow-hidden bg-muted/50 flex flex-col items-center justify-center cursor-pointer hover:bg-muted/70 transition-colors relative"
          onClick={onShowAll}
        >
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <p className="text-2xl md:text-3xl font-bold text-foreground">+{photos.length - 3}</p>
            <p className="text-xs md:text-sm text-muted-foreground mt-1">more photos</p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="bg-card rounded-lg p-4 shadow-card border border-border">
      <h2 className="text-sm md:text-base font-semibold text-foreground mb-3">Reference Photos</h2>
      {renderPhotos()}
    </div>
  );
};
