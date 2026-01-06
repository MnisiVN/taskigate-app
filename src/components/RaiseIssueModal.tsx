import { useState, useRef, useMemo, useEffect } from "react";
import { useFormMode } from "@/contexts/FormModeContext";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, Upload, X, Image as ImageIcon, DollarSign, RefreshCw, Clock } from "lucide-react";
import { LoadingOverlay } from "@/components/ui/loading-overlay";
import { useIsMobile } from "@/hooks/use-mobile";
import { toast } from "sonner";
import imageCompression from "browser-image-compression";
import { cn } from "@/lib/utils";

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

// Issue Types
const ISSUE_TYPES = [
  { 
    value: "discount", 
    label: "Request Discount",
    description: "Reduce payment due to incomplete or poor quality work",
    icon: DollarSign
  },
  { 
    value: "rework", 
    label: "Request Rework",
    description: "Ask tasker to fix issues within a new timeframe",
    icon: RefreshCw
  },
  { 
    value: "extend_inspection", 
    label: "Extend Inspection Time",
    description: "Need more time to review the deliverables",
    icon: Clock
  }
];

// Reason categories for discount and rework
const WORK_ISSUE_CATEGORIES = [
  { 
    value: "quality_issues", 
    label: "Quality Issues",
    description: "Work doesn't meet expected standards"
  },
  { 
    value: "incomplete_work", 
    label: "Incomplete Work",
    description: "Some deliverables are missing"
  },
  { 
    value: "scope_mismatch", 
    label: "Scope Mismatch",
    description: "Work differs from what was agreed"
  },
  { 
    value: "missed_deadline", 
    label: "Missed Deadline",
    description: "Work wasn't delivered on time"
  },
  { 
    value: "missing_documentation", 
    label: "Missing Documentation",
    description: "Required certificates or warranties not provided"
  },
  { 
    value: "other", 
    label: "Other",
    description: "Other issue not listed above"
  },
];

// Reason categories for extending inspection time
const INSPECTION_EXTENSION_CATEGORIES = [
  { 
    value: "complex_deliverables", 
    label: "Complex Deliverables",
    description: "Need more time to thoroughly check the work"
  },
  { 
    value: "third_party_verification", 
    label: "Awaiting Third-Party Verification",
    description: "Need external expert to review the work"
  },
  { 
    value: "personal_circumstances", 
    label: "Personal Circumstances",
    description: "Temporarily unavailable to review properly"
  },
  { 
    value: "other", 
    label: "Other",
    description: "Other reason for needing more time"
  },
];

interface RaiseIssueModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: {
    issueType: string;
    reasonCategory: string;
    reasonDetails: string;
    proposedChanges?: string;
    proposedRefund?: number;
    proposedDaysToDeliver?: number;
    proposedDaysToInspect?: number;
    attachments?: string[];
  }) => void;
  isSubmitting: boolean;
  maxRefundAmount?: number;
  taskId: string;
}

export const RaiseIssueModal = ({
  open,
  onOpenChange,
  onSubmit,
  isSubmitting,
  maxRefundAmount = 0,
  taskId,
}: RaiseIssueModalProps) => {
  const isMobile = useIsMobile();
  const { registerForm } = useFormMode();

  // Register form when modal is open to prevent disruptive refetches
  useEffect(() => {
    if (open) {
      const unregister = registerForm();
      return unregister;
    }
  }, [open, registerForm]);
  const [issueType, setIssueType] = useState<string>("discount");
  const [reasonCategory, setReasonCategory] = useState("");
  const [reasonDetails, setReasonDetails] = useState("");
  const [proposedChanges, setProposedChanges] = useState("");
  const [proposedRefund, setProposedRefund] = useState("0");
  const [proposedDaysToDeliver, setProposedDaysToDeliver] = useState("3");
  const [proposedDaysToInspect, setProposedDaysToInspect] = useState("2");
  const [uploadedPhotos, setUploadedPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedIssueType = ISSUE_TYPES.find(t => t.value === issueType);

  // Get appropriate reason categories based on issue type
  const reasonCategories = useMemo(() => {
    if (issueType === 'extend_inspection') {
      return INSPECTION_EXTENSION_CATEGORIES;
    }
    return WORK_ISSUE_CATEGORIES;
  }, [issueType]);

  // Reset reason category when issue type changes
  const handleIssueTypeChange = (newType: string) => {
    setIssueType(newType);
    setReasonCategory(""); // Reset to force user to select appropriate reason
  };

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
    const data: any = {
      issueType,
      reasonCategory,
      reasonDetails,
      attachments: uploadedPhotos.length > 0 ? uploadedPhotos : undefined,
    };

    // Add type-specific fields
    if (issueType === 'discount') {
      data.proposedRefund = proposedRefund ? parseFloat(proposedRefund) : undefined;
      // No proposedChanges for discount - client wants money, not fixes
    } else if (issueType === 'rework') {
      data.proposedDaysToDeliver = parseInt(proposedDaysToDeliver) || 3;
      data.proposedDaysToInspect = parseInt(proposedDaysToInspect) || 2;
      data.proposedChanges = proposedChanges || undefined;
    } else if (issueType === 'extend_inspection') {
      data.proposedDaysToInspect = parseInt(proposedDaysToInspect) || 3;
    }

    onSubmit(data);
    
    // Reset form
    setIssueType("discount");
    setReasonCategory("");
    setReasonDetails("");
    setProposedChanges("");
    setProposedRefund("0");
    setProposedDaysToDeliver("3");
    setProposedDaysToInspect("2");
    setUploadedPhotos([]);
  };

  const content = (
    <>
      {isMobile && (
        <div className="mb-4 px-4 pt-4">
          <h2 className="text-lg font-semibold">Raise an Issue</h2>
          <p className="text-sm text-muted-foreground">Report a problem with the completed work</p>
        </div>
      )}

      <div className="space-y-5 py-4 flex-1 overflow-y-auto px-4">
        {/* Issue Type Selection */}
        <div className="space-y-3">
          <Label className="text-sm font-medium">What do you need?</Label>
          <div className="grid grid-cols-1 gap-2">
            {ISSUE_TYPES.map((type) => {
              const Icon = type.icon;
              const isSelected = issueType === type.value;
              return (
                <button
                  key={type.value}
                  type="button"
                  onClick={() => handleIssueTypeChange(type.value)}
                  className={cn(
                    "flex items-start gap-3 p-3 rounded-xl border text-left transition-all",
                    isSelected 
                      ? "border-primary bg-primary/5 ring-1 ring-primary" 
                      : "border-border hover:border-muted-foreground/30"
                  )}
                >
                  <div className={cn(
                    "p-2 rounded-xl",
                    isSelected ? "bg-primary text-primary-foreground" : "bg-muted"
                  )}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={cn(
                      "font-medium text-sm",
                      isSelected && "text-primary"
                    )}>{type.label}</p>
                    <p className="text-xs text-muted-foreground">{type.description}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Reason Category - Dynamic based on issue type */}
        <div className="space-y-2">
          <Label htmlFor="category">
            {issueType === 'extend_inspection' ? "Why do you need more time?" : "What's the issue?"}
          </Label>
          <Select value={reasonCategory} onValueChange={setReasonCategory}>
            <SelectTrigger>
              <SelectValue placeholder="Select a reason" />
            </SelectTrigger>
            <SelectContent className="z-[9999] bg-popover border border-border">
              {reasonCategories.map((cat) => (
                <SelectItem key={cat.value} value={cat.value}>
                  <div className="flex flex-col">
                    <span>{cat.label}</span>
                    <span className="text-xs text-muted-foreground">{cat.description}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Details */}
        <div className="space-y-2">
          <Label htmlFor="details">
            {issueType === 'extend_inspection' ? "Explain why you need more time *" : "Describe the issue *"}
          </Label>
          <Textarea
            id="details"
            placeholder={issueType === 'extend_inspection' 
              ? "Explain why you need additional time to review..." 
              : "Explain what's wrong and what you expected..."}
            value={reasonDetails}
            onChange={(e) => setReasonDetails(e.target.value)}
            rows={3}
          />
        </div>

        {/* Type-specific fields */}
        {issueType === 'discount' && (
          <div className="space-y-2">
            <Label htmlFor="refund">Proposed discount amount (R)</Label>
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
                ? `Maximum: R${maxRefundAmount.toFixed(2)}`
                : "Enter the discount you're proposing"}
            </p>
          </div>
        )}

        {issueType === 'rework' && (
          <>
            <div className="space-y-2">
              <Label htmlFor="changes">What needs to be fixed? *</Label>
              <Textarea
                id="changes"
                placeholder="Describe the specific changes or fixes required..."
                value={proposedChanges}
                onChange={(e) => setProposedChanges(e.target.value)}
                rows={3}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="daysToDeliver">Days to fix</Label>
                <Input
                  id="daysToDeliver"
                  type="number"
                  min="1"
                  max="14"
                  value={proposedDaysToDeliver}
                  onChange={(e) => setProposedDaysToDeliver(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="daysToInspect">Days to review</Label>
                <Input
                  id="daysToInspect"
                  type="number"
                  min="1"
                  max="7"
                  value={proposedDaysToInspect}
                  onChange={(e) => setProposedDaysToInspect(e.target.value)}
                />
              </div>
            </div>
          </>
        )}

        {issueType === 'extend_inspection' && (
          <div className="space-y-2">
            <Label htmlFor="daysToInspect">Additional days needed</Label>
            <Input
              id="daysToInspect"
              type="number"
              min="1"
              max="7"
              value={proposedDaysToInspect}
              onChange={(e) => setProposedDaysToInspect(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              How many more days do you need to properly review the work?
            </p>
          </div>
        )}

        {/* Photo Upload Section */}
        <div className="space-y-3">
          <Label className="text-sm font-medium flex items-center gap-2">
            <ImageIcon className="h-4 w-4" />
            Add Issue Evidence Photos (Optional)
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
        </div>

        {/* Info alert */}
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            The tasker will have 48 hours to respond to your issue. If they don't respond or you can't reach an agreement, you can escalate to marketplace review.
          </AlertDescription>
        </Alert>
      </div>

      <div className="flex gap-3 p-4 border-t bg-background">
        <Button
          onClick={handleSubmit}
          disabled={isSubmitting || !reasonCategory || !reasonDetails || (issueType === 'rework' && !proposedChanges)}
          className="w-full"
        >
          {isSubmitting ? "Submitting..." : "Submit Issue"}
        </Button>
      </div>
    </>
  );

  if (isMobile) {
    return (
      <>
        <LoadingOverlay isOpen={isSubmitting} message="Submitting issue..." />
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
      <LoadingOverlay isOpen={isSubmitting} message="Submitting issue..." />
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[550px] max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Raise an Issue</DialogTitle>
            <DialogDescription>Report a problem with the completed work</DialogDescription>
          </DialogHeader>
          {content}
        </DialogContent>
      </Dialog>
    </>
  );
};
