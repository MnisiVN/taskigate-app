import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Camera, Image, FileText, MapPin, X } from "lucide-react";
import { toast } from "sonner";

interface AttachmentPickerProps {
  open: boolean;
  onClose: () => void;
  onAttachmentsSelected: (files: File[], type: 'file' | 'location', locationData?: { lat: number; lng: number; address?: string }) => void;
}

export const AttachmentPicker = ({ open, onClose, onAttachmentsSelected }: AttachmentPickerProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [capturingLocation, setCapturingLocation] = useState(false);

  const handleCamera = () => {
    cameraInputRef.current?.click();
  };

  const handleGallery = () => {
    if (fileInputRef.current) {
      fileInputRef.current.accept = "image/*";
      fileInputRef.current.multiple = true;
      fileInputRef.current.click();
    }
  };

  const handleDocument = () => {
    if (fileInputRef.current) {
      fileInputRef.current.accept = ".pdf,.doc,.docx,.xls,.xlsx,.txt";
      fileInputRef.current.multiple = true;
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      // Validate file sizes (10MB max)
      const oversizedFiles = files.filter(f => f.size > 10 * 1024 * 1024);
      if (oversizedFiles.length > 0) {
        toast.error(`Some files are too large. Maximum size is 10MB.`);
        return;
      }
      onAttachmentsSelected(files, 'file');
      onClose();
    }
    // Reset input
    e.target.value = '';
  };

  const handleLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser");
      return;
    }

    setCapturingLocation(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        
        // Try to get address from reverse geocoding (optional)
        let address = `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
          );
          const data = await response.json();
          if (data.display_name) {
            address = data.display_name;
          }
        } catch (error) {
          console.error('Reverse geocoding failed:', error);
        }

        setCapturingLocation(false);
        onAttachmentsSelected([], 'location', { lat: latitude, lng: longitude, address });
        onClose();
      },
      (error) => {
        setCapturingLocation(false);
        console.error('Geolocation error:', error);
        toast.error("Unable to get your location. Please enable location permissions.");
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  };

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={handleFileChange}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFileChange}
      />

      <Sheet open={open} onOpenChange={onClose}>
        <SheetContent side="bottom" className="h-auto rounded-t-3xl">
          <SheetHeader>
            <SheetTitle>Attach Files</SheetTitle>
          </SheetHeader>
          
          <div className="grid grid-cols-2 gap-4 mt-6 pb-4">
            <Button
              variant="outline"
              className="h-24 flex-col gap-2"
              onClick={handleCamera}
            >
              <Camera className="h-8 w-8" />
              <span>Camera</span>
            </Button>

            <Button
              variant="outline"
              className="h-24 flex-col gap-2"
              onClick={handleGallery}
            >
              <Image className="h-8 w-8" />
              <span>Gallery</span>
            </Button>

            <Button
              variant="outline"
              className="h-24 flex-col gap-2"
              onClick={handleDocument}
            >
              <FileText className="h-8 w-8" />
              <span>Document</span>
            </Button>

            <Button
              variant="outline"
              className="h-24 flex-col gap-2"
              onClick={handleLocation}
              disabled={capturingLocation}
            >
              <MapPin className="h-8 w-8" />
              <span>{capturingLocation ? 'Getting...' : 'Location'}</span>
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
};
