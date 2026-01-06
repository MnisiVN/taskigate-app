import { useState, useRef, useEffect } from "react";
import { useFormMode } from "@/contexts/FormModeContext";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { LoadingOverlay } from "@/components/ui/loading-overlay";
import { useIsMobile } from "@/hooks/use-mobile";
import { ArrowLeft, Upload, X, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";
import imageCompression from "browser-image-compression";

const IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

const compressImage = async (file: File): Promise<File> => {
  if (!IMAGE_TYPES.includes(file.type)) {
    return file;
  }

  try {
    const options = {
      maxSizeMB: 1,
      maxWidthOrHeight: 1920,
      useWebWorker: true,
      fileType: file.type,
    };

    const compressedFile = await imageCompression(file, options);
    return compressedFile;
  } catch (error) {
    console.error('Error compressing image:', error);
    return file;
  }
};

interface AmendmentRequestModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: {
    reasonCategory: string;
    reasonDetails: string;
    proposedChanges?: string;
    proposedRefund?: number;
    attachments?: string[];
  }) => void;
  isSubmitting: boolean;
  taskId: string;
}

const REASON_CATEGORIES = [
  { value: "missing_deliverables", label: "Missing or Low-Quality Deliverables" },
  { value: "scope_mismatch", label: "Scope Mismatch / Billing Issue" },
  { value: "missed_deadline", label: "Missed Deadlines" },
  { value: "missing_coc", label: "Missing Certificate of Compliance/Warranty" },
  { value: "no_proof", label: "No Proof / Can't Access Files" },
  { value: "other", label: "Other Issue" },
];

export const AmendmentRequestModal = ({
  open,
  onOpenChange,
  onSubmit,
  isSubmitting,
  taskId,
}: AmendmentRequestModalProps) => {
  const isMobile = useIsMobile();
  const { registerForm } = useFormMode();
  const [reasonCategory, setReasonCategory] = useState("");
  const [reasonDetails, setReasonDetails] = useState("");
  const [proposedChanges, setProposedChanges] = useState("");
  const [proposedRefund, setProposedRefund] = useState("");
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

  const handleSubmit = () => {
    onSubmit({
      reasonCategory,
      reasonDetails,
      proposedChanges: proposedChanges || undefined,
      proposedRefund: proposedRefund ? parseFloat(proposedRefund) : undefined,
      attachments: uploadedPhotos.length > 0 ? uploadedPhotos : undefined,
    });
    
    // Reset form
    setReasonCategory("");
    setReasonDetails("");
    setProposedChanges("");
    setProposedRefund("");
    setUploadedPhotos([]);
  };

  const content = (
    <>
      {isMobile && (
        <div className="flex items-center gap-4 mb-4 px-4 pt-2">
          <Button variant="ghost" size="icon" onClick={() => onOpenChange(false)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h2 className="text-lg font-semibold">Request Amendment</h2>
        </div>
      )}

      <div className="space-y-4 py-4 flex-1 overflow-y-auto px-4">
        <div className="space-y-2">
          <Label htmlFor="category">Reason Category</Label>
          <Select value={reasonCategory} onValueChange={setReasonCategory}>
            <SelectTrigger>
              <SelectValue placeholder="Select a reason" />
            </SelectTrigger>
            <SelectContent>
              {REASON_CATEGORIES.map((cat) => (
                <SelectItem key={cat.value} value={cat.value}>
                  {cat.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="details">Details</Label>
          <Textarea
            id="details"
            placeholder="Explain what needs to be fixed or changed..."
            value={reasonDetails}
            onChange={(e) => setReasonDetails(e.target.value)}
            rows={4}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="changes">Proposed Changes (Optional)</Label>
          <Textarea
            id="changes"
            placeholder="Describe the specific changes you'd like..."
            value={proposedChanges}
            onChange={(e) => setProposedChanges(e.target.value)}
            rows={3}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="refund">Proposed Partial Refund (Optional)</Label>
          <Input
            id="refund"
            type="number"
            step="0.01"
            placeholder="0.00"
            value={proposedRefund}
            onChange={(e) => setProposedRefund(e.target.value)}
          />
        </div>

        {/* Photo Upload Section */}
        <div className="space-y-3">
          <Label className="text-sm font-medium flex items-center gap-2">
            <ImageIcon className="h-4 w-4" />
            Add Evidence Photos (Optional)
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
                Processing...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4 mr-2" />
                {uploadedPhotos.length > 0 ? `Add more (${uploadedPhotos.length}/4)` : "Upload photos"}
              </>
            )}
          </Button>
          <p className="text-xs text-muted-foreground text-center">
            Photos help support your amendment request
          </p>
        </div>
      </div>

      <div className="flex gap-3 p-4 border-t bg-background">
        <Button
          variant="outline"
          onClick={() => onOpenChange(false)}
          disabled={isSubmitting}
          className="flex-1"
        >
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          disabled={isSubmitting || !reasonCategory || !reasonDetails}
          className="flex-1"
        >
          {isSubmitting ? "Submitting..." : "Submit Amendment Request"}
        </Button>
      </div>
    </>
  );

  if (isMobile) {
    return (
      <>
        <LoadingOverlay isOpen={isSubmitting} message="Submitting amendment request..." />
        <Drawer open={open} onOpenChange={onOpenChange}>
          <DrawerContent className="h-[95vh] h-[95dvh] flex flex-col">
            {content}
          </DrawerContent>
        </Drawer>
      </>
    );
  }

  return (
    <>
      <LoadingOverlay isOpen={isSubmitting} message="Submitting amendment request..." />
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Request Amendment</DialogTitle>
            <DialogDescription>
              Request changes or improvements to the completed work before final acceptance.
            </DialogDescription>
          </DialogHeader>
          {content}
        </DialogContent>
      </Dialog>
    </>
  );
};