import { useState, useRef } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, FileEdit, Upload, X, Image as ImageIcon } from "lucide-react";
import { LoadingOverlay } from "@/components/ui/loading-overlay";
import { useIsMobile } from "@/hooks/use-mobile";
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

interface DeclineCompletionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAmendment: (data: {
    reasonCategory: string;
    reasonDetails: string;
    proposedChanges?: string;
    proposedRefund?: number;
    attachments?: string[];
  }) => void;
  onDispute: (data: { reason: string }) => void;
  isSubmitting: boolean;
  maxRefundAmount?: number;
  taskId: string;
}

// Reason categories with their primary actions
const REASON_CATEGORIES = [
  { 
    value: "missing_deliverables", 
    label: "Missing or Low-Quality Deliverables",
    primaryAction: "amendment",
    description: "Request rework or additional work"
  },
  { 
    value: "scope_mismatch", 
    label: "Scope Mismatch / Billing Issue",
    primaryAction: "amendment",
    description: "Discuss scope changes or pricing"
  },
  { 
    value: "missed_deadline", 
    label: "Missed Deadlines",
    primaryAction: "amendment",
    description: "Request new timeline or discount"
  },
  { 
    value: "missing_coc", 
    label: "Missing Certificate of Compliance/Warranty",
    primaryAction: "amendment",
    description: "Request required documentation"
  },
  { 
    value: "no_proof", 
    label: "No Proof / Can't Access Files",
    primaryAction: "amendment",
    description: "Request evidence or access"
  },
  { 
    value: "fraud_suspicious", 
    label: "Suspicious Activity / Potential Fraud",
    primaryAction: "dispute",
    description: "Serious concerns requiring admin review"
  },
  { 
    value: "other", 
    label: "Other Issue",
    primaryAction: "amendment",
    description: "Any other concern"
  },
];

export const DeclineCompletionModal = ({
  open,
  onOpenChange,
  onAmendment,
  onDispute,
  isSubmitting,
  maxRefundAmount = 0,
  taskId,
}: DeclineCompletionModalProps) => {
  const isMobile = useIsMobile();
  const [reasonCategory, setReasonCategory] = useState(REASON_CATEGORIES[0].value);
  const [reasonDetails, setReasonDetails] = useState("");
  const [proposedChanges, setProposedChanges] = useState("");
  const [proposedRefund, setProposedRefund] = useState("0");
  const [escalateToDispute, setEscalateToDispute] = useState(false);
  const [uploadedPhotos, setUploadedPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedReason = REASON_CATEGORIES.find(r => r.value === reasonCategory);
  const willDispute = escalateToDispute || selectedReason?.primaryAction === "dispute";

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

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
    if (willDispute) {
      // Submit as dispute
      onDispute({
        reason: `${selectedReason?.label}: ${reasonDetails}`,
      });
    } else {
      // Submit as amendment request
      onAmendment({
        reasonCategory,
        reasonDetails,
        proposedChanges: proposedChanges || undefined,
        proposedRefund: proposedRefund ? parseFloat(proposedRefund) : undefined,
        attachments: uploadedPhotos.length > 0 ? uploadedPhotos : undefined,
      });
    }
    
    // Reset form
    setReasonCategory(REASON_CATEGORIES[0].value);
    setReasonDetails("");
    setProposedChanges("");
    setProposedRefund("0");
    setEscalateToDispute(false);
    setUploadedPhotos([]);
  };

  const content = (
    <>
      {isMobile && (
        <div className="mb-4 px-4 pt-4">
          <h2 className="text-lg font-semibold">Decline Completion</h2>
        </div>
      )}

      <div className="space-y-4 py-4 flex-1 overflow-y-auto px-4">
        <div className="space-y-2">
          <Label htmlFor="category">Reason for Declining</Label>
          <Select value={reasonCategory} onValueChange={setReasonCategory}>
            <SelectTrigger>
              <SelectValue placeholder="Select a reason" />
            </SelectTrigger>
            <SelectContent className="z-[9999] bg-popover border border-border">
              {REASON_CATEGORIES.map((cat) => (
                <SelectItem key={cat.value} value={cat.value}>
                  <div className="flex flex-col">
                    <span>{cat.label}</span>
                    <span className="text-xs text-muted-foreground">{cat.description}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {selectedReason && (
            <Alert className={willDispute ? "border-destructive" : ""}>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                {selectedReason.primaryAction === "dispute" 
                  ? "This issue will be escalated to admin dispute resolution."
                  : "This will request an amendment from the tasker. They'll have 48 hours to respond."
                }
              </AlertDescription>
            </Alert>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="details">Detailed Explanation *</Label>
          <Textarea
            id="details"
            placeholder="Explain the issue clearly..."
            value={reasonDetails}
            onChange={(e) => setReasonDetails(e.target.value)}
            rows={4}
          />
        </div>

        {selectedReason?.primaryAction === "amendment" && !escalateToDispute && (
          <>
            <div className="space-y-2">
              <Label htmlFor="changes">What Changes Are Needed?</Label>
              <Textarea
                id="changes"
                placeholder="Describe specific changes or fixes required..."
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
                min="0"
                max={maxRefundAmount}
                placeholder="0.00"
                value={proposedRefund}
                onChange={(e) => {
                  let value = e.target.value;
                  // Limit to 2 decimal places
                  if (value.includes('.')) {
                    const [whole, decimal] = value.split('.');
                    if (decimal && decimal.length > 2) {
                      value = `${whole}.${decimal.slice(0, 2)}`;
                    }
                  }
                  const numValue = parseFloat(value) || 0;
                  if (numValue <= maxRefundAmount) {
                    setProposedRefund(value);
                  } else {
                    setProposedRefund(maxRefundAmount.toFixed(2));
                  }
                }}
              />
              <p className="text-xs text-muted-foreground">
                {maxRefundAmount > 0 
                  ? `Maximum refund: R${maxRefundAmount.toFixed(2)} (after platform fees)`
                  : "Leave blank if no refund is needed"}
              </p>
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

            <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
              <input
                type="checkbox"
                id="escalate"
                checked={escalateToDispute}
                onChange={(e) => setEscalateToDispute(e.target.checked)}
                className="h-4 w-4"
              />
              <Label htmlFor="escalate" className="cursor-pointer text-sm">
                Escalate directly to dispute (skip amendment)
              </Label>
            </div>
          </>
        )}
      </div>

      <div className="flex gap-3 p-4 border-t bg-background">
        <Button
          onClick={handleSubmit}
          disabled={isSubmitting || !reasonCategory || !reasonDetails}
          variant={willDispute ? "destructive" : "default"}
          className="w-full"
        >
          {isSubmitting ? (
            "Submitting..."
          ) : willDispute ? (
            <>
              <AlertCircle className="mr-2 h-4 w-4" />
              Open Dispute
            </>
          ) : (
            <>
              <FileEdit className="mr-2 h-4 w-4" />
              Request Amendment
            </>
          )}
        </Button>
      </div>
    </>
  );

  if (isMobile) {
    return (
      <>
        <LoadingOverlay isOpen={isSubmitting} message="Submitting..." />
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
      <LoadingOverlay isOpen={isSubmitting} message="Submitting..." />
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[550px] max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Decline Completion</DialogTitle>
            <DialogDescription>
              Select the reason for declining and specify what needs to be addressed.
            </DialogDescription>
          </DialogHeader>
          {content}
        </DialogContent>
      </Dialog>
    </>
  );
};