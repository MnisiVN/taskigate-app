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
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 max-h-[70vh] overflow-y-auto">
        {photos.map((photo, index) => (
          <div
            key={index}
            className="aspect-square rounded-lg overflow-hidden bg-muted cursor-pointer hover:opacity-90 transition-opacity"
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
