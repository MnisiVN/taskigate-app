import { Image as ImageIcon } from "lucide-react";
import { useState } from "react";

interface TaskPhotosCardProps {
  photos: string[];
  onPhotoClick?: (photoUrl: string) => void;
  onShowAll?: () => void;
}

export const TaskPhotosCard = ({ photos, onPhotoClick, onShowAll }: TaskPhotosCardProps) => {
  if (!photos || photos.length === 0) return null;

  return (
    <div>
      <h2 className="text-sm md:text-base font-semibold text-foreground mb-3">Reference Photos</h2>
      <div className="flex gap-2 overflow-x-auto snap-x snap-mandatory scrollbar-hide pb-2">
        {photos.map((photo, idx) => (
          <div 
            key={idx} 
            className="flex-shrink-0 w-48 h-48 rounded-lg overflow-hidden cursor-pointer hover:opacity-90 transition-opacity snap-start"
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
      <style>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
};
