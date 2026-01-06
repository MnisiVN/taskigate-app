import { useState, useRef, useEffect } from "react";
import { useFormMode } from "@/contexts/FormModeContext";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Upload, X, ArrowLeft, XIcon, Image as ImageIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { LoadingOverlay } from "@/components/ui/loading-overlay";
import { useIsMobile } from "@/hooks/use-mobile";
import confetti from "canvas-confetti";
import imageCompression from "browser-image-compression";

const IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

const compressImage = async (file: File): Promise<File> => {
  if (!IMAGE_TYPES.includes(file.type)) {
    return file;
  }

  try {
    console.log(`Original image size: ${(file.size / 1024 / 1024).toFixed(2)} MB`);
    
    const options = {
      maxSizeMB: 1,
      maxWidthOrHeight: 1920,
      useWebWorker: true,
      fileType: file.type,
    };

    const compressedFile = await imageCompression(file, options);
    console.log(`Compressed image size: ${(compressedFile.size / 1024 / 1024).toFixed(2)} MB`);
    
    return compressedFile;
  } catch (error) {
    console.error('Error compressing image:', error);
    return file;
  }
};

interface CompletionEvidenceModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  taskId: string;
  onSubmit: (evidence: any[]) => void;
  isSubmitting: boolean;
  onClose?: () => void;
  onLoadingChange?: (isLoading: boolean, message?: string) => void;
}

export const CompletionEvidenceModal = ({
  open,
  onOpenChange,
  taskId,
  onSubmit,
  isSubmitting,
  onClose,
  onLoadingChange,
}: CompletionEvidenceModalProps) => {
  const isMobile = useIsMobile();
  const { registerForm } = useFormMode();
  const [notes, setNotes] = useState("");
  const [uploadedPhotos, setUploadedPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Register form when modal is open to prevent disruptive refetches
  useEffect(() => {
    if (open) {
      const unregister = registerForm();
      return unregister;
    }
  }, [open, registerForm]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    // Check if adding these files would exceed the 4 image limit
    const totalImages = uploadedPhotos.length + files.length;
    if (totalImages > 4) {
      const remaining = 4 - uploadedPhotos.length;
      toast.error(
        remaining > 0 
          ? `You can only upload ${remaining} more photo${remaining === 1 ? '' : 's'}. Maximum 4 photos allowed.`
          : "Maximum 4 photos allowed. Please remove some photos before adding more."
      );
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      return;
    }

    setUploading(true);
    try {
      // Compress and convert files to base64 for preview
      const filePromises = Array.from(files).map(async (file) => {
        // Compress image first
        const compressedFile = await compressImage(file);
        
        return new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(compressedFile);
        });
      });

      const base64Files = await Promise.all(filePromises);
      setUploadedPhotos([...uploadedPhotos, ...base64Files]);
    } catch (error: any) {
      console.error('Upload error:', error);
      toast.error("Failed to add photos. Please try again.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const removePhoto = (urlToRemove: string) => {
    setUploadedPhotos(uploadedPhotos.filter(url => url !== urlToRemove));
  };

  const handleSubmit = async () => {
    if (!notes && uploadedPhotos.length === 0) {
      toast.error("Please provide notes or upload at least one photo");
      return;
    }

    setUploading(true);
    try {
      const uploadedUrls: string[] = [];

      // Upload photos to Supabase Storage
      for (const base64Photo of uploadedPhotos) {
        // Convert base64 to blob
        const response = await fetch(base64Photo);
        const blob = await response.blob();
        
        const fileExt = blob.type.split('/')[1] || 'jpg';
        const fileName = `${taskId}/${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
        
        const { data, error } = await supabase.storage
          .from('task-attachments')
          .upload(fileName, blob);

        if (error) throw error;
        
        const { data: { publicUrl } } = supabase.storage
          .from('task-attachments')
          .getPublicUrl(fileName);
        
        uploadedUrls.push(publicUrl);
      }

      setUploading(false);

      const evidence = [
        // Only include notes if there's actual content
        ...(notes.trim() ? [{ type: 'notes', description: notes.trim(), content: notes.trim() }] : []),
        ...uploadedUrls.map(url => ({ type: 'file', url }))
      ];

      // Close modal immediately and show parent loading overlay
      onClose?.();
      onLoadingChange?.(true, "Submitting completion...");

      // Reset form
      setNotes("");
      setUploadedPhotos([]);

      // Submit in background (don't await - let parent handle navigation)
      onSubmit(evidence);
      
      // Trigger confetti celebration
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
    } catch (error) {
      console.error('Error uploading evidence:', error);
      toast.error("Failed to upload evidence");
      setUploading(false);
    }
  };

  const content = (
    <>
      {isMobile && (
        <div className="flex items-center justify-between mb-4 px-4 pt-4 border-b pb-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => onOpenChange(false)}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h2 className="text-lg font-semibold">Request Completion</h2>
          </div>
          <Button variant="ghost" size="icon" onClick={() => onOpenChange(false)}>
            <XIcon className="h-5 w-5" />
          </Button>
        </div>
      )}

      <div className="space-y-4 py-4 flex-1 overflow-y-auto px-4">
        <div className="space-y-2">
          <Label htmlFor="notes">Completion Notes</Label>
          <Textarea
            id="notes"
            placeholder="Describe what was completed and any important details..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={4}
          />
        </div>

        <div className="space-y-3">
          <Label className="text-sm font-medium flex items-center gap-2">
            <ImageIcon className="h-4 w-4" />
            Add photos (Optional)
          </Label>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*"
            onChange={handlePhotoUpload}
            className="hidden"
          />

          {uploadedPhotos.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {uploadedPhotos.map((photo, index) => (
                <div key={index} className="relative aspect-square rounded-lg overflow-hidden group">
                  <img 
                    src={photo} 
                    alt={`Evidence ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="absolute top-1.5 right-1.5 h-6 w-6 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => removePhoto(photo)}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          <Button
            type="button"
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading || uploadedPhotos.length >= 4}
            className="w-full h-11 border-2 border-dashed text-sm rounded-xl"
          >
            {uploading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-primary border-t-transparent mr-2" />
                Uploading...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4 mr-2" />
                {uploadedPhotos.length > 0 ? `Add more (${uploadedPhotos.length}/4)` : "Upload photos"}
              </>
            )}
          </Button>
          <p className="text-xs text-muted-foreground text-center">
            Photos help verify your completed work
          </p>
        </div>
      </div>

      <div className="flex gap-3 p-4 border-t bg-background">
        <Button
          onClick={handleSubmit}
          disabled={uploading || isSubmitting || (!notes && uploadedPhotos.length === 0)}
          className="flex-1"
        >
          {uploading || isSubmitting ? "Submitting..." : "Request Completion"}
        </Button>
      </div>
    </>
  );

  if (isMobile) {
    return (
      <>
        <LoadingOverlay isOpen={uploading} message="Uploading files..." />
        <Drawer open={open} onOpenChange={onOpenChange}>
          <DrawerContent className="h-screen h-[100dvh] flex flex-col">
            {content}
          </DrawerContent>
        </Drawer>
      </>
    );
  }

  return (
    <>
      <LoadingOverlay isOpen={uploading} message="Uploading files..." />
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Request Completion</DialogTitle>
            <DialogDescription>
              Upload proof of completed work, including photos, documents, certificates, or any required deliverables.
            </DialogDescription>
          </DialogHeader>
          {content}
        </DialogContent>
      </Dialog>
    </>
  );
};
