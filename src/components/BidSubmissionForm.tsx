import { useState, useRef, useEffect } from "react";
import { useFormMode } from "@/contexts/FormModeContext";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import { Label } from "./ui/label";
import { Zap, Calendar, Clock, CalendarPlus, Send, AlertCircle, Upload, X, ArrowLeft, Camera, Image as ImageIcon, Lightbulb, Star, Shield, Crown, CheckCircle2, Wrench, MapPin, Ban, UserCheck, Circle } from "lucide-react";
import { LoadingSpinner } from "./ui/loading-spinner";
import { useCreateBid } from "@/hooks/useBids";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";
import { LoadingOverlay } from "./ui/loading-overlay";
import { useAuth } from "@/contexts/AuthContext";
import { useTradeSafe90DayEarnings } from "@/hooks/useTradeSafe90DayEarnings";
import { useTaskerMetricsForTier } from "@/hooks/useTaskerMetricsForTier";
import { getEffectivePlatformFeePercent, calculateEffectiveTier, tierThresholds, type TierRequirements } from "@/lib/tierUtils";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Badge } from "./ui/badge";
import { cn, formatName } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import { useSuspensionStatus } from "@/hooks/useSuspensionStatus";
import { format } from "date-fns";
import { useLiveRating } from "@/hooks/useLiveRating";
import { useBidStats } from "@/hooks/useBidStats";
import { useProfileCompletion } from "@/hooks/useProfileCompletion";
import { Progress } from "./ui/progress";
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
interface BidSubmissionFormProps {
  taskId: string;
  taskBudget: string;
  taskTitle?: string;
  taskLocation?: string;
  taskDeadline?: string;
  onSuccess?: () => void;
  onClose?: () => void;
  onLoadingChange?: (isLoading: boolean, message?: string) => void;
  isMobile?: boolean;
}
export const BidSubmissionForm = ({
  taskId,
  taskBudget,
  taskTitle,
  taskLocation,
  taskDeadline,
  onSuccess,
  onClose,
  onLoadingChange,
  isMobile = false
}: BidSubmissionFormProps) => {
  const { registerForm } = useFormMode();
  
  // Register this form to prevent disruptive refetches
  useEffect(() => {
    const unregister = registerForm();
    return unregister;
  }, [registerForm]);

  const {
    user,
    profile: userProfile,
    loading: authLoading
  } = useAuth();
  const navigate = useNavigate();
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [selectedEta, setSelectedEta] = useState<"0" | "1" | "7" | "custom">("1");
  const [etaDays, setEtaDays] = useState("1");
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const createBid = useCreateBid();
  const queryClient = useQueryClient();
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Use React Query for bid stats (cached)
  const { data: bidStats } = useBidStats(taskId);
  const totalBids = bidStats?.totalBids || 0;
  const averageBid = bidStats?.averageBid || 0;
  
  // Use profile from auth context
  const profile = userProfile;
  
  // Fetch tasker's 90-day earnings and metrics for tier-based fee calculation
  const { data: earnings90Days = 0 } = useTradeSafe90DayEarnings(user?.id);
  const { data: tierMetrics } = useTaskerMetricsForTier(user?.id);
  const { data: liveRating } = useLiveRating(user?.id);
  
  // Build tier requirements for effective tier calculation
  const tierRequirements: TierRequirements = {
    earnings90Days,
    completionRate: tierMetrics?.completionRate ?? 100,
    rating: tierMetrics?.rating ?? 5.0,
    strikes: tierMetrics?.strikes ?? 0,
  };
  
  const platformFeePercent = getEffectivePlatformFeePercent(tierRequirements);
  const tierEligibility = calculateEffectiveTier(tierRequirements);
  const tierInfo = tierThresholds[tierEligibility.effectiveTier];

  // Check suspension status
  const { data: suspensionStatus } = useSuspensionStatus(user?.id);

  // Check profile completion
  const { completion: profileCompletion, loading: profileCompletionLoading } = useProfileCompletion(user?.id);

  // Check if user has tasker or admin role from cached roles
  const isTasker = userProfile?.role === 'tasker' || userProfile?.role === 'admin';
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    console.log('📸 Files selected:', files.length);

    // Convert FileList to Array immediately
    const fileArray = Array.from(files);

    try {
      // Compress images first
      console.log('📸 Compressing images...');
      const compressedFiles = await Promise.all(
        fileArray.map(file => compressImage(file))
      );
      console.log('📸 Compression complete');

      // Convert compressed files to base64 for immediate preview
      const filePromises = compressedFiles.map(async file => {
        return new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      });

      const base64Files = await Promise.all(filePromises);
      console.log('📸 Base64 URLs generated:', base64Files.length);
      console.log('📸 File array length:', compressedFiles.length);

      // Update both states - IMPORTANT: Update files first (use compressed files)
      setUploadedFiles(prev => {
        const newFiles = [...prev, ...compressedFiles];
        console.log('📸 Updated uploadedFiles count:', newFiles.length);
        return newFiles;
      });
      setPreviewUrls(prev => {
        const newUrls = [...prev, ...base64Files];
        console.log('📸 Updated preview URLs count:', newUrls.length);

        // Auto-scroll to bottom after state update
        requestAnimationFrame(() => {
          const el = scrollRef.current;
          if (el) {
            console.log('📸 Auto-scrolling to bottom');
            el.scrollTo({
              top: el.scrollHeight,
              behavior: 'smooth'
            });
          }
        });
        return newUrls;
      });
    } catch (error: any) {
      console.error('Upload error:', error);
      const errorMsg = error?.message?.toLowerCase() || '';
      const friendlyMsg = errorMsg.includes('size') || errorMsg.includes('large') ? "One or more photos are too large. Please use smaller files (max 10MB each)." : errorMsg.includes('type') || errorMsg.includes('format') ? "Unsupported file type. Please use JPG, PNG, or other common image formats." : "We couldn't add your photos. Please check your files and try again.";
      toast.error(friendlyMsg);
    } finally {
      // Clear file input so selecting same file again triggers change
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };
  const removeFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
    setPreviewUrls(prev => prev.filter((_, i) => i !== index));
  };
  const uploadFilesToStorage = async (userId: string): Promise<string[]> => {
    console.log('🔄 uploadFilesToStorage called with', uploadedFiles.length, 'files');
    if (uploadedFiles.length === 0) {
      console.warn('⚠️ No files to upload');
      return [];
    }
    setUploading(true);
    const uploadedUrls: string[] = [];
    try {
      for (const file of uploadedFiles) {
        console.log('📁 Uploading file:', file.name, 'Size:', file.size);
        const fileExt = file.name.split('.').pop();
        const fileName = `${userId}/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
        const {
          error: uploadError,
          data
        } = await supabase.storage.from('bid-attachments').upload(fileName, file, {
          cacheControl: '3600',
          upsert: false
        });
        if (uploadError) {
          console.error('❌ Upload error for', file.name, ':', uploadError);
          throw uploadError;
        }
        console.log('✅ File uploaded:', fileName);

        // Store just the path, not the full URL
        uploadedUrls.push(fileName);
      }
      console.log('✅ All files uploaded successfully:', uploadedUrls);
    } catch (error: any) {
      console.error('❌ Upload failed:', error);
      const errorMsg = error?.message?.toLowerCase() || '';
      const friendlyMsg = errorMsg.includes('size') || errorMsg.includes('large') ? "One or more files are too large. Maximum size is 10MB per file." : errorMsg.includes('type') || errorMsg.includes('format') ? "Unsupported file type. Please use images, PDFs, or videos." : "We couldn't upload your files. Please try again.";
      toast.error(friendlyMsg);
      throw error;
    } finally {
      setUploading(false);
    }
    return uploadedUrls;
  };

  // Handle ETA selection
  const handleEtaSelect = (eta: "0" | "1" | "7" | "custom") => {
    setSelectedEta(eta);
    if (eta === "0") setEtaDays("0");else if (eta === "1") setEtaDays("1");else if (eta === "7") setEtaDays("7");
    // For custom, keep current value or default to empty
  };

  // Calculate position indicator
  const getPositionIndicator = () => {
    if (!amount || averageBid === 0) return {
      text: "-",
      color: "text-muted-foreground"
    };
    const bidAmount = parseFloat(amount);
    const diff = (bidAmount - averageBid) / averageBid * 100;
    if (Math.abs(diff) < 10) return {
      text: "Competitive",
      color: "text-success"
    };
    if (diff < -10) return {
      text: "Below Average",
      color: "text-warning"
    };
    return {
      text: "Above Average",
      color: "text-destructive"
    };
  };

  // Calculate earnings
  const platformFee = amount ? parseFloat(amount) * (platformFeePercent / 100) : 0;
  const youReceive = amount ? parseFloat(amount) - platformFee : 0;
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !etaDays || !message.trim()) {
      toast.error("Please fill in all required fields");
      return;
    }
    const bidAmount = parseFloat(amount);
    if (isNaN(bidAmount) || bidAmount <= 0) {
      toast.error("Please enter a valid offer amount");
      return;
    }
    const days = selectedEta === "custom" ? parseInt(etaDays) : parseInt(etaDays);
    if (isNaN(days) || days < 0) {
      toast.error("Please enter a valid timeline");
      return;
    }
    try {
      const {
        data: {
          user
        }
      } = await supabase.auth.getUser();
      if (!user) {
        toast.error("You must be logged in to submit an offer");
        return;
      }
      console.log('📤 Submitting bid with', uploadedFiles.length, 'files to upload');
      console.log('📤 Preview URLs count:', previewUrls.length);

      // Upload files first (sheet stays open during upload)
      const attachmentUrls = await uploadFilesToStorage(user.id);
      console.log('📤 Uploaded URLs:', attachmentUrls);

      // Close the sheet immediately after upload completes
      onClose?.();

      // Notify parent to show loading overlay
      onLoadingChange?.(true, "Submitting offer...");

      // Submit bid in background
      createBid.mutateAsync({
        task_id: taskId,
        amount: bidAmount,
        message: message || "",
        eta_days: days,
        attachments: attachmentUrls
      })
        .then(async () => {
          // Ensure Recommended list is fresh before navigating
          await queryClient.refetchQueries({
            queryKey: ['recommended-tasks', user.id]
          });

          // Hide loading overlay and navigate
          onLoadingChange?.(false);
          onSuccess?.();
          navigate('/my-tasks?tab=pending_bids');
        })
        .catch((error: any) => {
          console.error('❌ Offer submission error:', error);
          const errorMsg = error?.message?.toLowerCase() || '';
          let friendlyMsg = "We couldn't submit your offer. Please try again.";
          if (errorMsg.includes('duplicate') || errorMsg.includes('already')) {
            friendlyMsg = "You've already submitted an offer for this task.";
          } else if (errorMsg.includes('permission') || errorMsg.includes('auth')) {
            friendlyMsg = "Your session expired. Please sign in again to submit your offer.";
          } else if (errorMsg.includes('network') || errorMsg.includes('fetch')) {
            friendlyMsg = "Connection problem. Please check your internet and try again.";
          } else if (errorMsg.includes('upload') || errorMsg.includes('storage')) {
            friendlyMsg = "Failed to upload attachments. Please try again.";
          }
          toast.error(friendlyMsg);
          onLoadingChange?.(false);
        });
    } catch (error: any) {
      // This catch handles file upload errors
      console.error('❌ File upload error:', error);
      onLoadingChange?.(false);
    }
  };

  // Show form skeleton until roles are loaded from context
  if (authLoading) {
    return (
      <div className="px-6 py-6 space-y-4">
        <div className="h-6 w-40 rounded bg-muted animate-pulse" />
        <div className="h-24 w-full rounded-xl bg-muted animate-pulse" />
        <div className="h-12 w-full rounded-xl bg-muted animate-pulse" />
      </div>
    );
  }
  if (!isTasker) {
    return <div className="px-6 py-6">
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            You need to have tasker access to submit offers. Your account doesn't currently have tasker permissions.
          </AlertDescription>
        </Alert>
      </div>;
  }

  // Show suspension warning if user is suspended
  if (suspensionStatus?.isSuspended) {
    return <div className="px-6 py-6 space-y-4">
        <Alert variant="destructive" className="border-destructive/50 bg-destructive/10">
          <Ban className="h-5 w-5" />
          <AlertTitle className="font-semibold">Account Suspended</AlertTitle>
          <AlertDescription className="mt-2 space-y-3">
            <p>
              Your account is currently suspended due to reaching 3 or more active strikes. 
              You cannot submit offers or accept new tasks during this period.
            </p>
            <div className="bg-background/50 rounded-lg p-3 space-y-1">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Suspension ends:</span>
                <span className="font-medium">
                  {suspensionStatus.suspendedUntil 
                    ? format(suspensionStatus.suspendedUntil, "PPP")
                    : "Unknown"}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Days remaining:</span>
                <span className="font-medium">{suspensionStatus.daysRemaining} days</span>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              If you believe this is an error, please contact support.
            </p>
          </AlertDescription>
        </Alert>
        <Button variant="outline" onClick={onClose} className="w-full">
          Close
        </Button>
      </div>;
  }

  // Show profile incomplete warning if profile is not 100% complete
  if (!profileCompletionLoading && profileCompletion && !profileCompletion.isComplete) {
    const incompleteItems = profileCompletion.items.filter(item => !item.completed);
    return (
      <div className="px-6 py-6 space-y-4">
        <Alert className="border-warning/50 bg-warning/10">
          <UserCheck className="h-5 w-5 text-warning" />
          <AlertTitle className="font-semibold">Complete Your Profile</AlertTitle>
          <AlertDescription className="mt-2 space-y-3">
            <p>
              Your profile must be 100% complete before you can submit offers. 
              This ensures clients can trust and verify your qualifications.
            </p>
            <div className="bg-background/50 rounded-lg p-3 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Profile Completion</span>
                <span className="text-sm font-bold text-warning">{profileCompletion.percentage}%</span>
              </div>
              <Progress value={profileCompletion.percentage} className="h-2" />
              <div className="space-y-2 mt-3">
                <p className="text-xs text-muted-foreground font-medium">Missing items:</p>
                {incompleteItems.slice(0, 4).map((item) => (
                  <button
                    key={item.label}
                    onClick={() => {
                      onClose?.();
                      if (item.action) navigate(item.action);
                    }}
                    className="flex items-center gap-2 w-full p-2 rounded-lg bg-background hover:bg-muted transition-colors text-left"
                  >
                    <Circle className="w-3 h-3 text-warning" />
                    <span className="text-xs text-foreground flex-1">{item.label}</span>
                    <span className="text-xs text-primary font-medium">Complete →</span>
                  </button>
                ))}
                {incompleteItems.length > 4 && (
                  <p className="text-xs text-muted-foreground">
                    +{incompleteItems.length - 4} more items
                  </p>
                )}
              </div>
            </div>
          </AlertDescription>
        </Alert>
        <div className="flex gap-2">
          <Button variant="outline" onClick={onClose} className="flex-1">
            Close
          </Button>
          <Button 
            onClick={() => {
              onClose?.();
              navigate('/profile-page');
            }} 
            className="flex-1"
          >
            Complete Profile
          </Button>
        </div>
      </div>
    );
  }
  const charCount = message.length;
  const charIndicator = charCount < 50 ? {
    icon: AlertCircle,
    text: "Too short",
    color: "text-destructive"
  } : charCount > 400 ? {
    icon: AlertCircle,
    text: "Getting long",
    color: "text-warning"
  } : {
    icon: CheckCircle2,
    text: "Good length",
    color: "text-success"
  };
  const CharIcon = charIndicator.icon;
  return <>
      <LoadingOverlay isOpen={uploading} message="Uploading files..." />
      
      <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
        {/* Scrollable Content */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto">
          <div className="px-4 py-6">

            {/* Task Summary Card - Always at top for visibility */}
            {taskTitle && <div className="bg-gradient-to-r from-primary/5 to-accent/5 rounded-xl p-4 border border-primary/10 mb-4">
                <div className="flex items-start space-x-3">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-foreground mb-1 line-clamp-2">{taskTitle}</h3>
                    <div className="flex items-center flex-wrap gap-3 text-sm text-muted-foreground">
                      {taskLocation && <span className="flex items-center space-x-1">
                          <MapPin className="h-3 w-3" />
                          <span>{taskLocation}</span>
                        </span>}
                      {taskDeadline && <span className="flex items-center space-x-1">
                          <Calendar className="h-3 w-3" />
                          <span>{taskDeadline}</span>
                        </span>}
                    </div>
                    <div className="mt-2 text-sm">
                      <span className="text-muted-foreground">Budget:</span>
                      <span className="font-bold text-primary ml-1">{taskBudget}</span>
                    </div>
                  </div>
                </div>
              </div>}

            {/* Two Column Layout for Desktop */}
            <div className="lg:grid lg:grid-cols-2 lg:gap-0 space-y-4 lg:space-y-0">
              
              {/* Left Column - Form Fields */}
              <div className="space-y-4 lg:pr-6 lg:border-r lg:border-border">
                {/* Bid Amount Section */}
                <div className="space-y-2">
                  <Label htmlFor="amount" className="text-sm font-medium">
                    Your Bid Amount <span className="text-destructive">*</span>
                  </Label>
                  
                  {/* Amount Input */}
                  <div className="relative">
                    <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground font-medium text-sm">R</div>
                    <Input id="amount" type="number" step="0.01" min="0" value={amount} onChange={e => setAmount(e.target.value)} className="h-11 pl-8 text-sm border-2 focus-visible:ring-offset-0" placeholder="0.00" required />
                  </div>

                  {/* Budget Guide */}
                  {totalBids > 0 && <div className="bg-muted/50 rounded-xl p-3 space-y-2 text-xs">
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Budget Range</span>
                        <span className="font-medium text-foreground">{taskBudget}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Average Bid</span>
                        <span className="font-medium text-accent">R{averageBid}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Your Position</span>
                        <span className={cn("font-medium", getPositionIndicator().color)}>
                          {getPositionIndicator().text}
                        </span>
                      </div>
                    </div>}
                </div>

                {/* Completion Time */}
                <div className="space-y-2">
                  <Label className="text-sm font-medium">When can you complete this?</Label>
                  <div className="grid grid-cols-2 gap-3">
                    <button type="button" onClick={() => handleEtaSelect("0")} className={cn("p-3 border-2 rounded-xl text-left transition-all duration-200", selectedEta === "0" ? "bg-primary text-primary-foreground border-primary" : "border-border hover:border-primary/50")}>
                      <div className="flex items-center space-x-2 mb-1">
                        <Zap className="h-4 w-4" />
                        <span className="font-medium text-sm">Today</span>
                      </div>
                      <div className={cn("text-xs", selectedEta === "0" ? "text-primary-foreground/80" : "text-muted-foreground")}>
                        Within 8 hours
                      </div>
                    </button>
                    
                    <button type="button" onClick={() => handleEtaSelect("1")} className={cn("p-3 border-2 rounded-xl text-left transition-all duration-200", selectedEta === "1" ? "bg-primary text-primary-foreground border-primary" : "border-border hover:border-primary/50")}>
                      <div className="flex items-center space-x-2 mb-1">
                        <Clock className="h-4 w-4" />
                        <span className="font-medium text-sm">Tomorrow</span>
                      </div>
                      <div className={cn("text-xs", selectedEta === "1" ? "text-primary-foreground/80" : "text-muted-foreground")}>
                        Within 24 hours
                      </div>
                    </button>
                    
                    <button type="button" onClick={() => handleEtaSelect("7")} className={cn("p-3 border-2 rounded-xl text-left transition-all duration-200", selectedEta === "7" ? "bg-primary text-primary-foreground border-primary" : "border-border hover:border-primary/50")}>
                      <div className="flex items-center space-x-2 mb-1">
                        <Calendar className="h-4 w-4" />
                        <span className="font-medium text-sm">This Week</span>
                      </div>
                      <div className={cn("text-xs", selectedEta === "7" ? "text-primary-foreground/80" : "text-muted-foreground")}>
                        Within 7 days
                      </div>
                    </button>
                    
                    <button type="button" onClick={() => handleEtaSelect("custom")} className={cn("p-3 border-2 rounded-xl text-left transition-all duration-200", selectedEta === "custom" ? "bg-primary text-primary-foreground border-primary" : "border-border hover:border-primary/50")}>
                      <div className="flex items-center space-x-2 mb-1">
                        <CalendarPlus className="h-4 w-4" />
                        <span className="font-medium text-sm">Custom</span>
                      </div>
                      <div className={cn("text-xs", selectedEta === "custom" ? "text-primary-foreground/80" : "text-muted-foreground")}>
                        Pick a date
                      </div>
                    </button>
                  </div>
                  
                  {selectedEta === "custom" && <div className="mt-2">
                      <Input type="number" min="0" value={etaDays} onChange={e => setEtaDays(e.target.value)} placeholder="Enter number of days" className="h-11 text-sm border-2 focus-visible:ring-offset-0" />
                    </div>}
                </div>

                {/* Message to Client */}
                <div className="space-y-2">
                  <Label htmlFor="message" className="text-sm font-medium">
                    Your Proposal <span className="text-destructive">*</span>
                  </Label>
                  <Textarea id="message" value={message} onChange={e => setMessage(e.target.value)} className="text-sm border-2 focus-visible:ring-offset-0 resize-none" rows={5} placeholder="Explain your approach, experience, or ask any questions..." maxLength={500} required />
                  <div className="flex justify-between items-center">
                    <div className="text-xs text-muted-foreground">
                      <span>{charCount}</span> / 500 characters
                    </div>
                    <div className={cn("text-xs flex items-center space-x-1", charIndicator.color)}>
                      <CharIcon className="h-3 w-3" />
                      <span>{charIndicator.text}</span>
                    </div>
                  </div>
                </div>

                {/* Add Photos */}
                <div className="space-y-3">
                  <Label className="text-sm font-medium flex items-center gap-2">
                    <ImageIcon className="h-4 w-4" />
                    Add photos (Optional)
                  </Label>
                  <input ref={fileInputRef} type="file" multiple accept="image/*" onChange={handleFileChange} className="hidden" />
                  
                  {previewUrls.length > 0 && <div className="grid grid-cols-3 gap-2">
                      {previewUrls.map((url, index) => <div key={index} className="relative aspect-square rounded-lg overflow-hidden group">
                          <img src={url} alt={`Upload ${index + 1}`} className="w-full h-full object-cover" />
                          <Button variant="destructive" size="icon" className="absolute top-1.5 right-1.5 h-6 w-6 rounded-full opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => removeFile(index)} type="button">
                            <X className="h-3 w-3" />
                          </Button>
                        </div>)}
                    </div>}
                  
                  <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()} disabled={uploading || previewUrls.length >= 4} className="w-full h-11 border-2 border-dashed text-sm">
                    {uploading ? <>
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-primary border-t-transparent mr-2" />
                        Uploading...
                      </> : <>
                        <Upload className="h-4 w-4 mr-2" />
                        {previewUrls.length > 0 ? `Add more (${previewUrls.length}/4)` : "Upload photos"}
                      </>}
                  </Button>
                  <p className="text-xs text-muted-foreground text-center">
                    Show your past work, tools, or certifications to increase your bid acceptance rate
                  </p>
                </div>
              </div>

              {/* Right Column - Profile & Breakdown (Desktop) */}
              <div className="space-y-4 lg:pl-6">
                {/* Your Profile Preview */}
                {profile && (
                  <div className="bg-muted/30 border-2 border-border rounded-xl p-4">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-12 w-12 lg:h-14 lg:w-14">
                        <AvatarImage src={profile.avatar_url || ""} />
                        <AvatarFallback className="text-base lg:text-lg">
                          {profile.first_name?.[0]}{profile.last_name?.[0]}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium text-sm lg:text-base text-foreground">
                          {formatName(profile.first_name, profile.last_name)}
                        </p>
                        <div className="flex items-center gap-1.5 text-xs lg:text-sm text-muted-foreground">
                          <Star className="h-3.5 w-3.5 lg:h-4 lg:w-4 text-warning fill-warning" />
                          <span className="font-medium">
                            {liveRating && liveRating.totalReviews > 0 
                              ? liveRating.rating.toFixed(1) 
                              : "New"}
                          </span>
                          <span>•</span>
                          <span>{liveRating?.totalReviews || 0} reviews</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Fee Breakdown */}
                <div className="bg-muted/30 border-2 border-border rounded-xl p-4">
                  <h4 className="text-sm font-medium text-foreground mb-3">Earnings Breakdown</h4>
                  <div className="space-y-2 text-xs lg:text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Your offer amount</span>
                      <span className="font-medium text-foreground">R{amount || 0}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Platform fee ({platformFeePercent}%)</span>
                      <span className="font-medium text-foreground">-R{platformFee.toFixed(2)}</span>
                    </div>
                    <div className="border-t border-border pt-2 mt-2">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-foreground">You'll receive</span>
                        <span className="font-bold text-lg lg:text-xl text-primary">R{youReceive.toFixed(0)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Tier Info Card (Desktop Only) */}
                <div className="hidden lg:block bg-gradient-to-br from-primary/5 to-accent/5 border-2 border-primary/20 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Crown className="h-4 w-4 text-primary" />
                    <span className="font-medium text-sm text-foreground">{tierInfo.label} Tier</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    You're paying {platformFeePercent}% platform fee. Complete more tasks to unlock lower fees!
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sheet Footer - sticky to prevent keyboard pushing it */}
        <div className="sticky bottom-0 px-6 py-4 border-t border-border bg-background flex items-center gap-3">
          <Button type="button" variant="outline" onClick={onClose} className="flex-1 h-11 font-medium rounded-full border-destructive text-destructive hover:bg-destructive hover:text-white">
            Cancel
          </Button>
          <Button type="submit" disabled={createBid.isPending || uploading} className="flex-1 h-11 font-medium rounded-full bg-success hover:bg-success/90 text-white">
            {uploading ? "Uploading..." : createBid.isPending ? "Submitting..." : "Submit Offer"}
          </Button>
        </div>
      </form>
    </>;
};