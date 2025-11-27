import { Dialog, DialogContent } from "./ui/dialog";
import { Drawer, DrawerContent } from "./ui/drawer";
import { X } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";

interface PhotoGalleryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  photos: string[];
  taskTitle: string;
}

export function PhotoGalleryModal({ open, onOpenChange, photos, taskTitle }: PhotoGalleryModalProps) {
  const isMobile = useIsMobile();

  const content = (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Task Photos ({photos.length})</h2>
        <button
          onClick={() => onOpenChange(false)}
          className="p-2 rounded-lg hover:bg-accent transition-colors"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory max-h-[70vh] pb-4 scrollbar-hide">
        {photos.map((photo, index) => (
          <div
            key={index}
            className="flex-shrink-0 w-80 h-80 rounded-lg overflow-hidden bg-muted cursor-pointer hover:opacity-90 transition-opacity snap-start"
            onClick={() => window.open(photo, '_blank')}
          >
            <img
              src={photo}
              alt={`${taskTitle} - Photo ${index + 1}`}
              className="w-full h-full object-cover"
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

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent className="p-6 max-h-[90vh]">
          {content}
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        {content}
      </DialogContent>
    </Dialog>
  );
}
