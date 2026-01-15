import { MapPin, Calendar, HandCoins, ArrowLeft, Star, CheckCircle2, Shield, Clock, Check, X, Loader2, Tag, AlertCircle, ChevronDown, Timer, MessageSquare, Send, Image as ImageIcon, User, ExternalLink, Edit, MoreVertical, Eye, Gavel, Bookmark, Phone, CreditCard, Share2, Trash2, Edit2, Users, ChevronRight, CheckCircle, FileText, DollarSign, Hammer, AlertTriangle } from "lucide-react";
import { TaskTitleCard } from "./task-details/TaskTitleCard";
import { TaskDescriptionCard } from "./task-details/TaskDescriptionCard";
import { TaskPhotosCard } from "./task-details/TaskPhotosCard";
import { TaskRequirementsCard } from "./task-details/TaskRequirementsCard";
import { TaskLocationCard } from "./task-details/TaskLocationCard";
import { AssignedTaskerCard } from "./task-details/AssignedTaskerCard";
import { Card, CardHeader, CardTitle, CardContent } from "./ui/card";
import { Skeleton } from "./ui/skeleton";
import { Button } from "./ui/button";
import { LoadingOverlay } from "./ui/loading-overlay";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "./ui/carousel";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Badge } from "./ui/badge";
import { Separator } from "./ui/separator";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "./ui/accordion";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./ui/collapsible";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "./ui/dialog";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription } from "./ui/drawer";
import { Sheet, SheetContent } from "./ui/sheet";
import { Textarea } from "./ui/textarea";
import { Label } from "./ui/label";
import { TaskMessageThread } from "./TaskMessageThread";
import { cn } from "@/lib/utils";
import { isSafeImageUrl } from "@/lib/urlValidation";
import { getStatusColorClasses, getStatusLabel } from "@/lib/taskStatusUtils";
import { useBids, useUpdateBidStatus } from "@/hooks/useBids";
import { useCompleteTask } from "@/hooks/useCompleteTask";
import { useRequestCompletion } from "@/hooks/useRequestCompletion";
import { useDispute } from "@/hooks/useDispute";
import { useDisputes } from "@/hooks/useDisputes";
import { useCancelTask } from "@/hooks/useCancelTask";
import { useCreateAmendment, useAmendments, useRespondToAmendment } from "@/hooks/useAmendment";
import { usePaymentLink } from "@/hooks/usePaymentLink";
import { useStartTask, LoadingStage } from "@/hooks/useStartTask";
import { useEscrow } from "@/hooks/useEscrow";
import { usePlatformSettings } from "@/hooks/usePlatformSettings";
import { BidSubmissionForm } from "./BidSubmissionForm";
import { BecomeTaskerInvite } from "./BecomeTaskerInvite";
import { TierBadge } from "./TierBadge";
import { CompletionEvidenceModal } from "./CompletionEvidenceModal";
import { DeclineCompletionModal } from "./DeclineCompletionModal";
import { PhotoGalleryModal } from "./PhotoGalleryModal";
import { AmendmentResponseSheet } from "./AmendmentResponseSheet";
import { formatDistanceToNow, differenceInMilliseconds, format } from "date-fns";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Input } from "./ui/input";
import { ScrollArea } from "./ui/scroll-area";
import { useRealtimeSubscription } from "@/hooks/useRealtimeSubscription";
import { useIsMobile } from "@/hooks/use-mobile";
import { useScrollDirection } from "@/hooks/useScrollDirection";
interface TaskDetailsProps {
  task: {
    id: string;
    title: string;
    description: string;
    budget: string;
    location: string;
    category: string;
    timeAgo: string;
    bids: number;
    isRemote: boolean;
    status: string;
    client_id: string;
    postedBy: {
      name: string;
      avatar: string;
    };
    photos?: string[];
    requirements?: string[];
    mapUrl?: string;
    completion_evidence?: Array<{
      notes?: string;
      fileUrls?: string[];
    }>;
  };
  onBack?: () => void;
}
export const TaskDetails = ({
  task,
  onBack
}: TaskDetailsProps) => {
  const {
    session,
    user
  } = useAuth();
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isTaskOwner, setIsTaskOwner] = useState(false);
  const [isTasker, setIsTasker] = useState(false);
  const [isAssignedTasker, setIsAssignedTasker] = useState(false);
  const [totalBidCount, setTotalBidCount] = useState<number>(0);
  const [disputeReason, setDisputeReason] = useState("");
  const [isDisputeDialogOpen, setIsDisputeDialogOpen] = useState(false);
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const isBottomBarVisible = useScrollDirection();
  const [searchParams] = useSearchParams();
  const previewAwaitingPayment = searchParams.get("preview") === "awaiting-payment";
  const [processingBid, setProcessingBid] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("Processing...");
  const [timeRemaining, setTimeRemaining] = useState<string>("");
  const [autoApprovalTimer, setAutoApprovalTimer] = useState<string>("");
  const [isStartingTask, setIsStartingTask] = useState(false);
  const [bidsExpanded, setBidsExpanded] = useState(false);
  const [isEvidenceModalOpen, setIsEvidenceModalOpen] = useState(false);
  const [isDeclineModalOpen, setIsDeclineModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false);
  const [isBidDialogOpen, setIsBidDialogOpen] = useState(false);
  const [selectedImageUrl, setSelectedImageUrl] = useState<string | null>(null);
  const [amendmentResponse, setAmendmentResponse] = useState("");
  const [selectedAmendmentId, setSelectedAmendmentId] = useState<string | null>(null);
  const [isEvidenceGalleryOpen, setIsEvidenceGalleryOpen] = useState(false);
  const [evidencePhotos, setEvidencePhotos] = useState<string[]>([]);
  const [isPhotoGalleryOpen, setIsPhotoGalleryOpen] = useState(false);
  const [isAmendmentSheetOpen, setIsAmendmentSheetOpen] = useState(false);
  const [isMessageSheetOpen, setIsMessageSheetOpen] = useState(false);
  const [startTaskMessage, setStartTaskMessage] = useState("Starting task...");
  const [bidSubmissionLoading, setBidSubmissionLoading] = useState({ isLoading: false, message: '' });
  const [completeTaskStage, setCompleteTaskStage] = useState<'idle' | 'completing' | 'releasing' | 'done'>('idle');

  // Bids are fetched via RPC function (bypasses RLS, works like bid count)
  const {
    data: bids,
    isLoading: bidsLoading,
    isError: bidsError
  } = useBids(task.id, true);
  const {
    escrow: escrowDetails
  } = useEscrow(task.id);
  const {
    data: amendments
  } = useAmendments(task.id);
  const {
    data: disputes
  } = useDisputes();
  const updateBidStatus = useUpdateBidStatus();
  const completeTask = useCompleteTask();
  const requestCompletion = useRequestCompletion();
  const createDispute = useDispute();
  const createAmendment = useCreateAmendment();
  const respondToAmendment = useRespondToAmendment();
  const cancelTask = useCancelTask();
  const getPaymentLink = usePaymentLink();
  const {
    loadingStage,
    mutation: startTask
  } = useStartTask();
  const {
    data: platformSettings
  } = usePlatformSettings();
  const platformFeePercent = platformSettings?.platformFeePercent || 8;

  // Enable messaging when task has an assigned tasker
  const shouldEnableMessaging = task.status !== "open" && (isTaskOwner || isAssignedTasker);

  // Timer display for awaiting_review (10-minute auto-approval window)
  useEffect(() => {
    if (task.status !== "awaiting_review" || !isTaskOwner) {
      setAutoApprovalTimer("");
      return;
    }

    // Check if there's a pending amendment - if so, stop the timer
    const hasPendingAmendment = amendments?.some(a => a.status === "pending");
    if (hasPendingAmendment) {
      setAutoApprovalTimer("");
      return;
    }
    const completionRequestedAt = (task as any).completion_requested_at;
    if (!completionRequestedAt) return;
    const updateTimer = () => {
      const requestedTime = new Date(completionRequestedAt);
      const deadline = new Date(requestedTime.getTime() + 24 * 60 * 60 * 1000); // 24 hours
      const now = new Date();
      const diff = differenceInMilliseconds(deadline, now);
      if (diff <= 0) {
        setAutoApprovalTimer("Processing...");
        return;
      }
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor(diff % (1000 * 60 * 60) / (1000 * 60));
      const seconds = Math.floor(diff % (1000 * 60) / 1000);
      setAutoApprovalTimer(`${hours}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`);
    };
    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [task.status, task, isTaskOwner, amendments]);

  // Rotating messages for start task
  useEffect(() => {
    if (loadingStage === "idle") {
      setStartTaskMessage("Starting task...");
      return;
    }
    const messages = ["Starting your task...", "Setting up task details...", "Notifying payment provider...", "Confirming escrow status...", "Almost there...", "Finalizing task setup..."];
    let index = 0;
    const interval = setInterval(() => {
      index = (index + 1) % messages.length;
      setStartTaskMessage(messages[index]);
    }, 2000);
    return () => clearInterval(interval);
  }, [loadingStage]);

  // Countdown timer for dispute window (24-hour window after completion)
  useEffect(() => {
    if (task.status !== "completed" || !isTaskOwner) {
      setTimeRemaining("");
      return;
    }
    const updateCountdown = () => {
      const taskUpdatedAt = (task as any).updated_at;
      if (!taskUpdatedAt) return;
      const updatedTime = new Date(taskUpdatedAt);
      const deadline = new Date(updatedTime.getTime() + 24 * 60 * 60 * 1000); // 24 hours
      const now = new Date();
      const diff = differenceInMilliseconds(deadline, now);
      if (diff <= 0) {
        setTimeRemaining("Time expired");
        return;
      }
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor(diff % (1000 * 60 * 60) / (1000 * 60));
      setTimeRemaining(`${hours}h ${minutes}m remaining`);
    };
    updateCountdown();
    const interval = setInterval(updateCountdown, 60000); // Update every minute

    return () => clearInterval(interval);
  }, [task.status, task, isTaskOwner]);
  useEffect(() => {
    const initializeUser = async () => {
      if (!user) return;
      setCurrentUserId(user.id);
      setIsTaskOwner(user.id === task.client_id);

      // Check if user is a tasker
      const {
        data: profile
      } = await supabase.from("profiles").select("role").eq("user_id", user.id).single();
      setIsTasker(profile?.role === "tasker" || profile?.role === "admin");

      // Check if user is the assigned tasker (from accepted bid)
      const acceptedBid = bids?.find(bid => bid.status === "accepted");
      const isAssigned = !!acceptedBid && acceptedBid.tasker_id === user.id;
      console.log("🔍 Start Task Debug:", {
        userId: user.id,
        taskStatus: task.status,
        acceptedBid,
        isAssignedTasker: isAssigned,
        bidsCount: bids?.length
      });
      setIsAssignedTasker(isAssigned);
    };

    // Fetch total bid count using the database function
    const fetchBidCount = async () => {
      const {
        data,
        error
      } = await supabase.rpc("get_task_bid_count", {
        task_uuid: task.id
      });
      if (!error && data !== null) {
        setTotalBidCount(data);
      }
    };
    initializeUser();
    fetchBidCount();
  }, [task.client_id, task.id, task.status, bids, user]);
  const userBid = bids?.find(bid => bid.tasker_id === currentUserId);
  const acceptedBid = bids?.find(bid => bid.status === "accepted");
  const isTaskAssigned = !!acceptedBid;

  // Only show bid form when:
  // 1. Bids have finished loading
  // 2. User is not the task owner
  // 3. User hasn't already submitted a bid
  // 4. Task is still open
  // 5. User has tasker role
  const canBid = !bidsLoading && currentUserId && !isTaskOwner && !userBid && task.status === "open" && isTasker;
  const shouldShowBecomeTaskerInvite = !bidsLoading && currentUserId && !isTaskOwner && !userBid && task.status === "open" && !isTasker;
  const handleAcceptBid = async (bidId: string) => {
    setLoadingMessage("Accepting offer...");
    setProcessingBid(true);
    try {
      const result = await updateBidStatus.mutateAsync({
        bidId,
        status: "accepted"
      });

      // Check if tradeSafeId is returned, then redirect to hosted payment immediately
      if ((result as any)?.data?.tradeSafeId) {
        try {
          setLoadingMessage("Preparing checkout...");

          // Fetch checkout link and redirect immediately without delay
          const {
            data,
            error
          } = await supabase.functions.invoke("get-checkout-link", {
            body: {
              tradeSafeId: (result as any).data.tradeSafeId
            }
          });
          if (error) throw error;
          if (data?.checkoutUrl) {
            setLoadingMessage("Redirecting to payment...");
            // Redirect immediately
            window.location.href = data.checkoutUrl;
            // Keep processing state true to prevent any further interactions
            return;
          } else {
            throw new Error("No checkout URL returned");
          }
        } catch (redirectError: any) {
          throw redirectError;
        }
      } else {
        setProcessingBid(false);
      }
    } catch (error: any) {
      console.error("Error accepting offer:", error);
      const errorMsg = error?.message || String(error);
      const errorLower = errorMsg.toLowerCase();
      let friendlyMsg: string;
      let actionLabel = "Dismiss";
      let onAction = () => {};

      // Check for circuit breaker / service unavailable errors
      if (errorLower.includes("temporarily unavailable") || errorLower.includes("retry in")) {
        // Extract retry time if present
        const retryMatch = errorMsg.match(/retry in (\d+) seconds/);
        const retrySeconds = retryMatch ? parseInt(retryMatch[1]) : 60;
        friendlyMsg = `Payment provider is temporarily down. The system will automatically retry in ${retrySeconds} seconds. You can also try again manually.`;
        actionLabel = "Retry Now";
        onAction = () => {
          // Clear the bid ID from closure
          const currentBidId = (error as any).bidId;
          if (currentBidId) {
            handleAcceptBid(currentBidId);
          }
        };
      } else if (errorLower.includes("timeout") || errorLower.includes("timed out")) {
        friendlyMsg = "The payment system is taking longer than usual. Please try again in a moment.";
        actionLabel = "Retry";
        onAction = () => handleAcceptBid((error as any).bidId || "");
      } else if (errorLower.includes("network") || errorLower.includes("fetch failed")) {
        friendlyMsg = "Connection issue detected. Please check your internet and try again.";
        actionLabel = "Retry";
        onAction = () => handleAcceptBid((error as any).bidId || "");
      } else if (errorLower.includes("payment") || errorLower.includes("checkout")) {
        friendlyMsg = "Payment setup failed. Please try again or contact support.";
      } else if (errorLower.includes("already")) {
        friendlyMsg = "This offer has already been processed.";
      } else if (errorLower.includes("token") || errorLower.includes("profile incomplete")) {
        friendlyMsg = "Account verification failed. Please ensure your profile is complete.";
      } else if (errorLower.includes("tradesafe")) {
        friendlyMsg = "Payment provider is temporarily unavailable. Please try again in a few moments.";
        actionLabel = "Retry";
        onAction = () => handleAcceptBid((error as any).bidId || "");
      } else {
        friendlyMsg = `Failed to accept offer: ${errorMsg}`;
      }
      toast.error(friendlyMsg, {
        duration: 15000,
        // Longer duration for circuit breaker errors
        action: {
          label: actionLabel,
          onClick: onAction
        }
      });
      setProcessingBid(false);
    }
  };
  const handleRejectBid = async (bidId: string) => {
    setProcessingBid(true);
    try {
      await updateBidStatus.mutateAsync({
        bidId,
        status: "rejected"
      });
    } catch (error: any) {
      const friendlyMsg = "We couldn't reject this offer. Please try again.";
      toast.error(friendlyMsg);
    } finally {
      setProcessingBid(false);
    }
  };
  const handleCompleteTask = async () => {
    try {
      setCompleteTaskStage('completing');
      setTimeout(() => setCompleteTaskStage('releasing'), 800);
      await completeTask.mutateAsync(task.id);
      setCompleteTaskStage('done');
      await new Promise(resolve => setTimeout(resolve, 1000));
    } catch (error) {
      // Error toast is handled in the hook
    } finally {
      setCompleteTaskStage('idle');
    }
  };
  const handleRequestCompletion = async (evidence: any[]) => {
    try {
      await requestCompletion.mutateAsync({
        taskId: task.id,
        evidence
      });
      // Close modal - navigation handled by hook
      setIsEvidenceModalOpen(false);
    } catch (error) {
      // Error is handled in hook - keep modal open on error
    }
  };
  const handleDeclineAmendment = async (data: any) => {
    try {
      await createAmendment.mutateAsync({
        ...data,
        taskId: task.id
      });
      setIsDeclineModalOpen(false);
    } catch (error) {
      // Error toast is handled in the hook
    }
  };
  const handleDeclineDispute = async (data: {
    reason: string;
  }) => {
    try {
      await createDispute.mutateAsync({
        taskId: task.id,
        reason: data.reason
      });
      setIsDeclineModalOpen(false);
    } catch (error) {
      // Error toast is handled in the hook
    }
  };
  const handleCancelTask = async () => {
    if (!cancelReason.trim()) {
      toast.error("Please provide a cancellation reason");
      return;
    }
    try {
      await cancelTask.mutateAsync({
        taskId: task.id,
        reason: cancelReason
      });
      setIsCancelDialogOpen(false);
      setCancelReason("");
    } catch (error) {
      // Error toast is handled in the hook
    }
  };
  const handleDispute = async () => {
    if (!disputeReason.trim()) {
      toast.error("Please describe the issue");
      return;
    }
    try {
      await createDispute.mutateAsync({
        taskId: task.id,
        reason: disputeReason
      });
      setIsDisputeDialogOpen(false);
      setDisputeReason("");
    } catch (error) {
      // Error toast is handled in the hook
    }
  };
  const handleStartTask = async () => {
    setIsStartingTask(true);
    try {
      await startTask.mutateAsync(task.id);
      // Clear loading state - navigation handled by hook
      setIsStartingTask(false);
    } catch (error) {
      setIsStartingTask(false);
      // Error toast is handled in the hook - stay on page
    }
  };
  const handleRespondToAmendment = async (amendmentId: string, accepted: boolean) => {
    if (!amendmentResponse.trim()) {
      toast.error("Please provide a response");
      return;
    }
    try {
      await respondToAmendment.mutateAsync({
        amendmentId,
        taskId: task.id,
        accepted,
        response: amendmentResponse
      });
      setAmendmentResponse("");
      setSelectedAmendmentId(null);
      setIsAmendmentSheetOpen(false);
    } catch (error) {
      // Error toast is handled in the hook
    }
  };

  // Reset loading state when task status changes from 'assigned'
  useEffect(() => {
    if (isStartingTask && task.status !== "assigned") {
      setIsStartingTask(false);
    }
  }, [task.status, isStartingTask]);
  const handlePayNow = async () => {
    if (!escrowDetails?.provider_ref) {
      toast.error("Payment details not found. Please refresh the page or contact support if this continues.");
      return;
    }

    // Prevent multiple clicks
    if (processingBid) return;
    setProcessingBid(true);
    setLoadingMessage("Loading payment...");
    try {
      // Capture current tab from URL or default to 'client-pending-payment'
      const currentTab = searchParams.get("tab") || "client-pending-payment";

      // Fetch checkout link and redirect to hosted page
      const {
        data,
        error
      } = await supabase.functions.invoke("get-checkout-link", {
        body: {
          tradeSafeId: escrowDetails.provider_ref,
          returnTab: currentTab
        }
      });
      if (error) throw error;
      if (data?.checkoutUrl) {
        window.location.href = data.checkoutUrl;
        // Keep processing state to prevent further clicks
        return;
      } else {
        throw new Error("No checkout URL returned");
      }
    } catch (error: any) {
      const errorMsg = error?.message?.toLowerCase() || "";
      const friendlyMsg = errorMsg.includes("network") || errorMsg.includes("fetch") ? "Connection problem. Please check your internet and try again." : errorMsg.includes("payment") ? "We couldn't load the payment page. Please try again or contact support." : "Something went wrong. Please try again or contact support if this continues.";
      toast.error(friendlyMsg);
      setProcessingBid(false);
    }
  };
  const getStatusColor = (status: string) => {
    return getStatusColorClasses(status);
  };
  const getBidStatusColor = (status: string) => {
    switch (status) {
      case "accepted":
        return "bg-success/10 text-success border-success/20";
      case "rejected":
        return "bg-destructive/10 text-destructive border-destructive/20";
      case "pending":
        return "bg-warning/10 text-warning-foreground border-warning/20";
      default:
        return "bg-muted text-muted-foreground border-border";
    }
  };
  return <>
      <LoadingOverlay isOpen={loadingStage !== "idle"} message={startTaskMessage} />
      <div className={cn("bg-background overflow-x-hidden", onBack && "min-h-screen")}>
        {/* Mobile Back Navigation Bar */}
        {onBack && <div className="md:hidden bg-primary backdrop-blur-sm border-b border-primary-foreground/20 fixed top-0 left-0 right-0 z-[1000]">
            <div className="flex items-center justify-between gap-3 px-4 py-1.5">
              <div className="flex items-center gap-3">
                <Button variant="ghost" size="icon" onClick={onBack} className="shrink-0 h-9 w-9 text-primary-foreground hover:bg-primary-foreground/10">
                  <ArrowLeft className="h-5 w-5" />
                </Button>
                <h1 className="text-lg font-semibold text-primary-foreground">Task Details</h1>
              </div>
            </div>
          </div>}

        {/* Desktop Back Button */}
        {onBack && <div className="hidden md:block max-w-7xl mx-auto px-3 md:px-6 lg:px-8 pt-3 md:pt-6 lg:pt-8">
            <Button variant="ghost" size="sm" onClick={onBack} className="group hover:bg-primary/10 transition-all duration-300 -ml-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 md:w-10 md:h-10 bg-primary/10 rounded-full flex items-center justify-center group-hover:bg-primary/20 transition-all duration-300 group-hover:scale-110">
                  <ArrowLeft className="h-4 w-4 md:h-5 md:w-5 text-primary" />
                </div>
                <span className="font-semibold text-sm md:text-lg">Back to tasks</span>
              </div>
            </Button>
          </div>}

        {/* Mobile-first design - Status-specific views */}
        {(() => {
        const acceptedBid = bids?.find(bid => bid.status === "accepted");
        const otherBids = bids?.filter(bid => bid.status === "pending" && bid.id !== acceptedBid?.id).slice(0, 2);
        const isAcceptedTasker = acceptedBid?.tasker_id === currentUserId;

        // ====================
        // OPEN STATUS - Tasker viewing (can bid)
        // ====================
        if (task.status === "open" && !isTaskOwner) {
        return <div className="min-h-screen bg-background pb-20 md:pb-8 pt-[57px] md:pt-0">
              <main className="md:max-w-7xl md:mx-auto md:px-6 md:py-8">
                <div className="space-y-2">
                  {/* Status Banner */}
                  <section className="px-[5px] md:px-0">
                    <Card className="bg-primary/5 border-primary/20">
                      <div className="p-4 md:p-6">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center space-x-3">
                            <div className="w-2 h-2 bg-primary rounded-full animate-pulse"></div>
                            <span className="text-sm md:text-base font-medium text-primary">Open for Offers</span>
                          </div>
                          <span className="text-xs md:text-sm text-muted-foreground">{task.timeAgo}</span>
                        </div>
                        <p className="text-xs md:text-sm text-foreground mt-2">
                          <Eye className="inline h-3 w-3 md:h-4 md:w-4 mr-1" />
                          {totalBidCount} {totalBidCount === 1 ? "offer" : "offers"} received
                        </p>
                      </div>
                    </Card>
                  </section>

                  <div className="space-y-2 md:grid md:grid-cols-3 md:gap-4 md:space-y-0">
                    {/* Main Content Column */}
                    <div className="md:col-span-2 space-y-2">
                      {/* Combined Task Info Card */}
                      <section className="px-[5px] md:px-0">
                        <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                          {/* Task Title Section */}
                          <div className="mb-3">
                            <TaskTitleCard title={task.title} budget={task.budget} location={task.location} isRemote={task.isRemote} category={task.category} timeAgo={task.timeAgo} totalBidCount={totalBidCount} isAssigned={isTaskAssigned} />
                          </div>
                          
                          {/* Task Description Section */}
                          <div className="pt-3 border-t border-border mb-3">
                            <TaskDescriptionCard description={task.description} />
                          </div>
                          
                          {/* Task Photos Section */}
                          {task.photos && task.photos.length > 0 && (
                            <div className="pt-3 border-t border-border mb-3">
                              <TaskPhotosCard photos={task.photos} onPhotoClick={url => setSelectedImageUrl(url)} onShowAll={() => setIsPhotoGalleryOpen(true)} />
                            </div>
                          )}
                          
                          {/* Posted By Section */}
                          {task.postedBy && (
                            <div className="pt-3 border-t border-border">
                              <div className="flex items-center space-x-2">
                                {isTaskOwner ? (
                                  <>
                                    <Avatar className="w-8 h-8 flex-shrink-0">
                                      <AvatarImage src={task.postedBy.avatar} alt={task.postedBy.name} />
                                      <AvatarFallback className="text-xs">
                                        {task.postedBy.name.split(' ').map(n => n.charAt(0)).join('').slice(0, 2).toUpperCase()}
                                      </AvatarFallback>
                                    </Avatar>
                                    <div>
                                      <p className="text-xs font-medium text-foreground">You posted this task</p>
                                      <div className="flex items-center text-xs text-muted-foreground">
                                        <Eye className="mr-1 h-3 w-3" />
                                        <span>Visible to taskers</span>
                                      </div>
                                    </div>
                                  </>
                                ) : (
                                  <>
                                    <Avatar className="w-8 h-8 flex-shrink-0">
                                      <AvatarImage src={task.postedBy.avatar} alt={task.postedBy.name} />
                                      <AvatarFallback className="text-xs">
                                        {task.postedBy.name.split(' ').map(n => n.charAt(0)).join('').slice(0, 2).toUpperCase()}
                                      </AvatarFallback>
                                    </Avatar>
                                    <div>
                                      <p className="text-xs font-medium text-foreground">Posted by {task.postedBy.name}</p>
                                      <div className="flex items-center text-xs text-muted-foreground">
                                        <User className="mr-1 h-3 w-3" />
                                        <span>Client</span>
                                      </div>
                                    </div>
                                  </>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </section>

                      {/* Task Requirements Card */}
                      {task.requirements && task.requirements.length > 0 && <section className="px-[5px] md:px-0">
                          <TaskRequirementsCard requirements={task.requirements} />
                        </section>}

                      {/* Task Location Card */}
                      {!task.isRemote && (
                        <section className="px-[5px] md:px-0">
                          <TaskLocationCard location={task.location} mapUrl={task.mapUrl} />
                        </section>
                      )}

                      {/* Action Buttons - Desktop Only */}
                      <section className="hidden md:block px-[5px] md:px-0">
                        <Card>
                          <CardContent className="p-6">
                            {canBid ? <div className="flex flex-col gap-3">
                                <Button className="w-full py-6 rounded-lg font-medium text-base" onClick={() => setIsBidDialogOpen(true)}>
                                  <Gavel className="h-5 w-5 mr-2" />
                                  Submit Your Offer
                                </Button>
                                <Button variant="outline" size="lg" className="w-full py-6" onClick={() => setIsMessageSheetOpen(true)}>
                                  <MessageSquare className="h-5 w-5 mr-2" />
                                  Message Client
                                </Button>
                              </div> : userBid ? <div className="flex flex-col gap-3">
                                <div className="p-4 bg-success/10 border border-success/20 rounded-lg text-center">
                                  <Check className="h-6 w-6 mx-auto mb-2 text-success" />
                                  <p className="font-semibold text-success">Offer Submitted</p>
                                  <p className="text-2xl font-bold text-foreground mt-1">R{userBid.amount}</p>
                                </div>
                                <Button variant="outline" size="lg" className="w-full py-6" onClick={() => setIsMessageSheetOpen(true)}>
                                  <MessageSquare className="h-5 w-5 mr-2" />
                                  Message Client
                                </Button>
                              </div> : shouldShowBecomeTaskerInvite ? <Button className="w-full py-6 text-base" onClick={() => navigate("/become-tasker")}>
                                Become a Tasker to Submit Offers
                              </Button> : null}
                          </CardContent>
                        </Card>
                      </section>
                    </div>

                    {/* Sidebar Column - Desktop */}
                    <div className="md:col-span-1 space-y-2">
                      {/* Current Bids Summary - Mobile */}
                      {totalBidCount > 0 && <section className="px-[5px] md:hidden">
                          <Card>
                            <CardContent className="p-4">
                              <div className="flex items-center justify-between mb-3">
                                <h3 className="text-sm font-semibold text-foreground">Offers Received</h3>
                                <div className="flex items-center space-x-2">
                                  <span className="text-sm text-muted-foreground">
                                    {totalBidCount} {totalBidCount === 1 ? "offer" : "offers"}
                                  </span>
                                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                                </div>
                              </div>

                              <div className="space-y-2">
                                {bids?.slice(0, 2).map(bid => <div key={bid.id} onClick={() => navigate(`/bid/${bid.id}?taskId=${task.id}`)} className="flex items-center justify-between p-3 bg-muted rounded-lg cursor-pointer hover:bg-muted/80 transition-colors">
                                    <div className="flex items-center space-x-3">
                                      <Avatar className="w-8 h-8">
                                        <AvatarImage src={bid.profiles?.avatar_url || ""} />
                                        <AvatarFallback>
                                          {bid.profiles?.first_name?.[0]}
                                          {bid.profiles?.last_name?.[0]}
                                        </AvatarFallback>
                                      </Avatar>
                                      <div>
                                        <div className="font-medium text-sm text-foreground">
                                          {bid.profiles?.first_name} {bid.profiles?.last_name}
                                        </div>
                                        <div className="flex items-center space-x-1 text-xs text-muted-foreground">
                                          <Star className="h-3 w-3 text-warning fill-warning" />
                                          <span>
                                            {bid.profiles?.rating ? Number(bid.profiles.rating).toFixed(1) : "4.9"} •{" "}
                                            {bid.profiles?.total_reviews || 0} tasks
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                    <div className="text-right">
                                      <div className="font-bold text-sm text-foreground">R{bid.amount}</div>
                                      <div className="text-xs text-muted-foreground">
                                        {formatDistanceToNow(new Date(bid.created_at), {
                                  addSuffix: true
                                })}
                                      </div>
                                    </div>
                                  </div>)}

                                {totalBidCount > 2 && <button className="w-full py-2 text-sm text-primary font-medium">
                                    View All Offers ({totalBidCount})
                                  </button>}
                              </div>
                            </CardContent>
                          </Card>
                        </section>}
                    </div>
                  </div>
                </div>
              </main>

                {/* Bottom Action Bar - Mobile Only */}
                <div className={cn(
                  "md:hidden fixed bottom-0 left-0 right-0 bg-background border-t border-border p-4 z-50 transition-transform duration-300",
                  isBottomBarVisible ? "translate-y-0" : "translate-y-full"
                )}>
                  {canBid ? <div className="space-y-2">
                      <div className="flex space-x-3">
                        <Button variant="outline" size="icon" className="w-12 h-12 rounded-lg" onClick={() => setIsMessageSheetOpen(true)}>
                          <MessageSquare className="h-5 w-5" />
                        </Button>
                        <Button className="flex-1 h-12 rounded-lg font-medium" onClick={() => setIsBidDialogOpen(true)}>
                          <Gavel className="h-4 w-4 mr-2" />
                          Submit Offer
                        </Button>
                      </div>
                      <p className="text-[10px] text-muted-foreground text-center flex items-center justify-center gap-1">
                        <Shield className="h-3 w-3 flex-shrink-0 text-success" />
                        <span>Secure escrow • Get paid when work is approved</span>
                      </p>
                    </div> : userBid ? <div className="space-y-2">
                      <div className="flex space-x-3">
                        <Button variant="outline" size="icon" className="w-12 h-12 rounded-lg" onClick={() => setIsMessageSheetOpen(true)}>
                          <MessageSquare className="h-5 w-5" />
                        </Button>
                        <Button variant="outline" className="flex-1 h-12" disabled>
                          <Check className="h-4 w-4 mr-2" />
                          Offer Submitted
                        </Button>
                      </div>
                      <p className="text-[10px] text-muted-foreground text-center flex items-center justify-center gap-1">
                        <Shield className="h-3 w-3 flex-shrink-0 text-success" />
                        <span>Offer pending • Client will review shortly</span>
                      </p>
                    </div> : shouldShowBecomeTaskerInvite ? <div className="flex space-x-3">
                      <Button className="flex-1 h-12" onClick={() => navigate("/become-tasker")}>
                        Become a Tasker to Make Offers
                      </Button>
                    </div> : null}
                </div>
              </div>;
        }

        // ====================
        // OPEN STATUS - Client viewing (owns task)
        // ====================
        if (task.status === "open" && isTaskOwner) {
          return <div className="min-h-screen bg-background pb-32 md:pb-8 pt-[57px] md:pt-0">
                <main className="md:max-w-7xl md:mx-auto md:px-6 md:py-8">
                  {/* Status Banner */}
                  <section className="px-[5px] md:px-0 py-2 md:py-0">
                    <div className="px-4 md:px-6 py-3 md:py-4 bg-primary/10 border border-primary/20 rounded-lg">
                        <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="w-2 h-2 bg-primary rounded-full animate-pulse"></div>
                          <span className="text-sm font-medium text-primary">Receiving Offers</span>
                        </div>
                        <span className="text-xs text-muted-foreground">{task.timeAgo}</span>
                      </div>
                      <div className="mt-2 text-xs text-foreground">
                        <Eye className="inline h-3 w-3 mr-1" />
                        {totalBidCount} {totalBidCount === 1 ? "offer" : "offers"} received
                      </div>
                    </div>
                  </section>

                  <div className="md:grid md:grid-cols-3 md:gap-3">
                    {/* Main Content */}
                    <div className="md:col-span-2 space-y-2">
                      {/* Combined Task Info Card */}
                      <section className="px-[5px] md:px-0">
                        <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                          {/* Task Title Section */}
                          <div className="mb-3">
                            <TaskTitleCard title={task.title} budget={task.budget} location={task.location} isRemote={task.isRemote} category={task.category} timeAgo={task.timeAgo} totalBidCount={totalBidCount} isAssigned={isTaskAssigned} />
                          </div>
                          
                          {/* Task Description Section */}
                          <div className="pt-3 border-t border-border mb-3">
                            <TaskDescriptionCard description={task.description} />
                          </div>
                          
                          {/* Task Photos Section */}
                          {task.photos && task.photos.length > 0 && (
                            <div className="pt-3 border-t border-border mb-3">
                              <TaskPhotosCard photos={task.photos} onPhotoClick={setSelectedImageUrl} />
                            </div>
                          )}
                          
                          {/* Posted By Section */}
                          {task.postedBy && (
                            <div className="pt-3 border-t border-border">
                              <div className="flex items-center space-x-2">
                                {isTaskOwner ? (
                                  <>
                                    <Avatar className="w-8 h-8 flex-shrink-0">
                                      <AvatarImage src={task.postedBy.avatar} alt={task.postedBy.name} />
                                      <AvatarFallback className="text-xs">
                                        {task.postedBy.name.split(' ').map(n => n.charAt(0)).join('').slice(0, 2).toUpperCase()}
                                      </AvatarFallback>
                                    </Avatar>
                                    <div>
                                      <p className="text-xs font-medium text-foreground">You posted this task</p>
                                      <div className="flex items-center text-xs text-muted-foreground">
                                        <Eye className="mr-1 h-3 w-3" />
                                        <span>Visible to taskers</span>
                                      </div>
                                    </div>
                                  </>
                                ) : (
                                  <>
                                    <Avatar className="w-8 h-8 flex-shrink-0">
                                      <AvatarImage src={task.postedBy.avatar} alt={task.postedBy.name} />
                                      <AvatarFallback className="text-xs">
                                        {task.postedBy.name.split(' ').map(n => n.charAt(0)).join('').slice(0, 2).toUpperCase()}
                                      </AvatarFallback>
                                    </Avatar>
                                    <div>
                                      <p className="text-xs font-medium text-foreground">Posted by {task.postedBy.name}</p>
                                      <div className="flex items-center text-xs text-muted-foreground">
                                        <User className="mr-1 h-3 w-3" />
                                        <span>Client</span>
                                      </div>
                                    </div>
                                  </>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </section>

                      {/* Bid Statistics - Mobile */}
                      {totalBidCount > 0 && bids && bids.length > 0 && <section className="px-[5px] md:hidden">
                          <Card>
                            <CardContent className="p-[5px]">
                              <h3 className="text-sm font-semibold text-foreground mb-3">Offer Statistics</h3>
                              <div className="grid grid-cols-3 gap-3">
                                <div className="p-3 bg-primary/5 rounded-lg">
                                  <div className="text-lg font-bold text-primary">
                                    R{Math.round(bids.reduce((acc, bid) => acc + bid.amount, 0) / bids.length)}
                                  </div>
                                  <div className="text-xs text-muted-foreground">Avg Offer</div>
                                </div>
                                <div className="p-3 bg-primary/5 rounded-lg">
                                  <div className="text-lg font-bold text-primary">{totalBidCount}</div>
                                  <div className="text-xs text-muted-foreground">Total Offers</div>
                                </div>
                                <div className="p-3 bg-primary/5 rounded-lg">
                                  <div className="text-lg font-bold text-primary">
                                    R{Math.min(...bids.map(bid => bid.amount))}
                                  </div>
                                  <div className="text-xs text-muted-foreground">Lowest Offer</div>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        </section>}

                      {/* Bids Overview */}
                      <section className="px-[5px] md:px-0">
                        <div className="bg-background rounded-lg p-4 md:p-6 shadow-card border border-border">
                          <div className="flex items-center justify-between mb-3 md:mb-4">
                            <h3 className="text-sm md:text-lg font-semibold text-foreground">Offers Received</h3>
                            {totalBidCount > 0 && <span className="px-2 md:px-3 py-1 md:py-1.5 bg-accent text-accent-foreground text-xs md:text-sm rounded-full font-medium">
                                {totalBidCount} New
                              </span>}
                          </div>

                          {totalBidCount > 0 && bids && bids.length > 0 ? <>
                              {/* Best Bid Highlight */}
                              <div onClick={() => navigate(`/bid/${bids[0].id}?taskId=${task.id}`)} className="bg-success/5 border border-success/20 rounded-lg p-3 mb-3 cursor-pointer hover:bg-success/10 transition-colors">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center space-x-3">
                                    <Avatar className="w-10 h-10">
                                      <AvatarImage src={bids[0].profiles?.avatar_url || ""} />
                                      <AvatarFallback>
                                        {bids[0].profiles?.first_name?.[0]}
                                        {bids[0].profiles?.last_name?.[0]}
                                      </AvatarFallback>
                                    </Avatar>
                                    <div>
                                      <div className="font-semibold text-sm text-foreground">
                                        {bids[0].profiles?.first_name} {bids[0].profiles?.last_name}
                                      </div>
                                      <div className="flex items-center space-x-1 text-xs text-muted-foreground">
                                        <Star className="h-3 w-3 text-warning fill-warning" />
                                        <span>
                                          {bids[0].profiles?.rating ? Number(bids[0].profiles.rating).toFixed(1) : "New"}{" "}
                                          • {bids[0].profiles?.total_reviews || 0} tasks
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                  <div className="text-right flex items-center space-x-2">
                                    <div>
                                      <div className="font-bold text-success">R{bids[0].amount}</div>
                                      <div className="text-xs text-success">Best Value</div>
                                    </div>
                                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                                  </div>
                                </div>
                                {bids[0].message && <div className="mt-3 text-xs text-muted-foreground">
                                    "{bids[0].message.substring(0, 100)}..."
                                  </div>}
                              </div>

                              {/* Other Bids */}
                              {bids.length > 1 && <div className="space-y-2">
                                  {bids.slice(1, 3).map(bid => <div key={bid.id} onClick={() => navigate(`/bid/${bid.id}?taskId=${task.id}`)} className="flex items-center justify-between p-3 bg-muted rounded-lg cursor-pointer hover:bg-muted/80 transition-colors">
                                      <div className="flex items-center space-x-3">
                                        <Avatar className="w-8 h-8">
                                          <AvatarImage src={bid.profiles?.avatar_url || ""} />
                                          <AvatarFallback>
                                            {bid.profiles?.first_name?.[0]}
                                            {bid.profiles?.last_name?.[0]}
                                          </AvatarFallback>
                                        </Avatar>
                                        <div>
                                          <div className="font-medium text-sm text-foreground">
                                            {bid.profiles?.first_name} {bid.profiles?.last_name}
                                          </div>
                                          <div className="flex items-center space-x-1 text-xs text-muted-foreground">
                                            <Star className="h-3 w-3 text-warning fill-warning" />
                                            <span>
                                              {bid.profiles?.rating ? Number(bid.profiles.rating).toFixed(1) : "New"}
                                            </span>
                                          </div>
                                        </div>
                                      </div>
                                      <div className="text-right flex items-center space-x-2">
                                        <div>
                                          <div className="font-bold text-sm text-foreground">R{bid.amount}</div>
                                          <div className="text-xs text-muted-foreground">
                                            {formatDistanceToNow(new Date(bid.created_at), {
                                    addSuffix: true
                                  })}
                                          </div>
                                        </div>
                                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                                      </div>
                                    </div>)}

                                  {bids.length > 3 && <div className="text-center py-2">
                                      <button onClick={e => {
                              e.stopPropagation();
                              setBidsExpanded(true);
                            }} className="text-sm text-primary font-medium hover:underline">
                                        View All {totalBidCount} Offers
                                      </button>
                                    </div>}
                                </div>}
                            </> : <div className="text-center py-8 text-muted-foreground">
                              <Users className="w-12 h-12 mx-auto mb-2 opacity-50" />
                              <p className="text-sm">No offers yet. Check back soon!</p>
                            </div>}
                        </div>
                      </section>

                      {/* Task Actions - Desktop Only */}
                      <section className="hidden md:block px-[5px] md:px-0">
                        <div className="bg-background rounded-lg p-6 shadow-card border border-border">
                          <h3 className="text-base font-semibold text-foreground mb-3">Actions</h3>
                          <div className="flex gap-3">
                            <Button className="flex-1 py-6 text-base" onClick={() => setBidsExpanded(true)} disabled={totalBidCount === 0}>
                              <Check className="h-5 w-5 mr-2" />
                              Review All Offers ({totalBidCount})
                            </Button>
                            <Button variant="outline" size="lg" className="px-6" onClick={() => setIsCancelDialogOpen(true)}>
                              <Trash2 className="h-5 w-5 mr-2" />
                              Cancel
                            </Button>
                          </div>
                        </div>
                      </section>
                    </div>

                    {/* Sidebar */}
                    <div className="hidden md:block md:col-span-1 space-y-2">
                      {/* Task Performance Stats */}
                      {isTaskOwner && totalBidCount > 0 && bids && bids.length > 0 && <section>
                          <div className="bg-background rounded-lg p-[5px] shadow-card border border-border">
                            <h3 className="text-base font-semibold text-foreground mb-3">Offer Statistics</h3>
                            <div className="grid grid-cols-3 gap-3">
                              <div className="p-4 bg-primary/5 rounded-lg">
                                <div className="text-2xl font-bold text-primary">
                                  R{Math.round(bids.reduce((acc, bid) => acc + bid.amount, 0) / bids.length)}
                                </div>
                                <div className="text-sm text-muted-foreground">Avg Offer</div>
                              </div>
                              <div className="p-4 bg-primary/5 rounded-lg">
                                <div className="text-2xl font-bold text-primary">{totalBidCount}</div>
                                <div className="text-sm text-muted-foreground">Total Offers</div>
                              </div>
                              <div className="p-4 bg-primary/5 rounded-lg">
                                <div className="text-2xl font-bold text-primary">
                                  R{Math.min(...bids.map(bid => bid.amount))}
                                </div>
                                <div className="text-sm text-muted-foreground">Lowest Offer</div>
                              </div>
                            </div>
                          </div>
                        </section>}

                      {/* Quick Actions - Desktop */}
                      <section>
                        <div className="bg-background rounded-lg p-6 shadow-card border border-border">
                          <h3 className="text-base font-semibold text-foreground mb-3">Quick Actions</h3>
                          <div className="space-y-2">
                            <button className="w-full flex items-center justify-between p-4 bg-muted rounded-lg hover:bg-muted/80 transition-colors">
                              <div className="flex items-center space-x-3">
                                <Edit2 className="h-5 w-5 text-primary" />
                                <span className="font-medium text-foreground">Edit Task</span>
                              </div>
                              <ChevronRight className="h-5 w-5 text-muted-foreground" />
                            </button>

                            <button className="w-full flex items-center justify-between p-4 bg-muted rounded-lg hover:bg-muted/80 transition-colors">
                              <div className="flex items-center space-x-3">
                                <Share2 className="h-5 w-5 text-primary" />
                                <span className="font-medium text-foreground">Share Task</span>
                              </div>
                              <ChevronRight className="h-5 w-5 text-muted-foreground" />
                            </button>
                          </div>
                        </div>
                      </section>
                    </div>
                  </div>
                </main>

                {/* Bottom Action Bar - Mobile Only */}
                <div className={cn(
                  "md:hidden fixed bottom-0 left-0 right-0 bg-card border-t border-border px-4 py-3 z-40 safe-area-bottom transition-transform duration-300",
                  isBottomBarVisible ? "translate-y-0" : "translate-y-full"
                )}>
                  <div className="space-y-2">
                    <Button className="w-full h-11" onClick={() => setBidsExpanded(true)} disabled={totalBidCount === 0}>
                      <Check className="h-4 w-4 mr-2" />
                      Review Offers ({totalBidCount})
                    </Button>
                    <p className="text-[10px] text-muted-foreground text-center flex items-center justify-center gap-1">
                      <Shield className="h-3 w-3 flex-shrink-0 text-success" />
                      <span>Compare offers • Choose the best fit</span>
                    </p>
                  </div>
                </div>
              </div>;
        }

        // ====================
        // ASSIGNED STATUS - Bid accepted, awaiting payment (TASKER VIEW)
        // ====================
        if (isAcceptedTasker && task.status === "assigned" && escrowDetails?.status === "pending_deposit") {
          return <div className="min-h-screen bg-background pb-32">
                <main>
                  {/* Status Banner */}
                  <section className="px-[5px] md:px-0 py-2 md:py-0">
                    <div className="px-4 py-3 bg-warning/10 border border-warning/20 rounded-lg">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="w-2 h-2 bg-warning rounded-full animate-pulse"></div>
                          <span className="text-sm font-medium text-warning">Awaiting Payment</span>
                        </div>
                        <span className="text-xs text-muted-foreground">Offer accepted {task.timeAgo}</span>
                      </div>
                      <div className="mt-2 text-xs text-muted-foreground">
                        <Clock className="inline h-3 w-3 mr-1" />
                        Tasker will begin work once client payment is secured
                      </div>
                    </div>
                  </section>

                  {/* Combined Task Info Card */}
                  <section className="px-4 md:py-0">
                    <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                      {/* Task Title Section */}
                      <div className="mb-3">
                        <TaskTitleCard title={task.title} budget={task.budget} location={task.location} isRemote={task.isRemote} category={task.category} timeAgo={task.timeAgo} totalBidCount={totalBidCount} isAssigned={isTaskAssigned} />
                      </div>
                      
                      {/* Task Description Section */}
                      <div className="pt-3 border-t border-border mb-3">
                        <TaskDescriptionCard description={task.description} />
                      </div>
                      
                      {/* Task Photos Section */}
                      {task.photos && task.photos.length > 0 && (
                        <div className="pt-3 border-t border-border mb-3">
                          <TaskPhotosCard photos={task.photos} onPhotoClick={url => setSelectedImageUrl(url)} onShowAll={() => setIsPhotoGalleryOpen(true)} />
                        </div>
                      )}
                      
                      {/* Posted By Section */}
                      {task.postedBy && (
                        <div className="pt-3 border-t border-border">
                          <div className="flex items-center space-x-2">
                            <Avatar className="w-8 h-8 flex-shrink-0">
                              <AvatarImage src={task.postedBy.avatar} alt={task.postedBy.name} />
                              <AvatarFallback className="text-xs">
                                {task.postedBy.name.split(' ').map(n => n.charAt(0)).join('').slice(0, 2).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="text-xs font-medium text-foreground">Posted by {task.postedBy.name}</p>
                              <div className="flex items-center text-xs text-muted-foreground">
                                <User className="mr-1 h-3 w-3" />
                                <span>Client</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </section>

                  {/* Your Accepted Offer */}
                  <section className="px-[5px]">
                    <div className="bg-background rounded-lg p-4 shadow-card border border-border">
                      <div className="flex items-center justify-between mb-3">
                        <h2 className="text-sm font-semibold text-foreground">Your Accepted Offer</h2>
                        <span className="px-2 py-1 bg-success/10 text-success text-xs font-medium rounded-full">
                          <Check className="inline h-3 w-3 mr-1" />
                          Accepted
                        </span>
                      </div>

                      <div className="bg-gradient-to-r from-success/5 to-success/10 rounded-lg p-3 border border-success/20">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium text-foreground">Your Offer Amount</span>
                          <span className="text-lg font-bold text-success">
                            {acceptedBid ? `R${acceptedBid.amount}` : task.budget}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
                          <span>Estimated Duration</span>
                          <span>{(acceptedBid as any)?.completion_time || "6-8 hours"}</span>
                        </div>
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>Completion by</span>
                          <span>Flexible</span>
                        </div>
                      </div>

                      {acceptedBid?.message && <div className="mt-3 p-3 bg-muted rounded-lg">
                          <p className="text-sm text-muted-foreground italic">"{acceptedBid.message}"</p>
                        </div>}
                    </div>
                  </section>

                  {/* Payment Status */}
                  <section className="px-[5px]">
                    <div className="bg-background rounded-lg p-4 shadow-card border border-border">
                      <div className="flex items-center space-x-3 mb-3">
                        <div className="w-10 h-10 bg-warning/10 rounded-lg flex items-center justify-center">
                          <CreditCard className="h-5 w-5 text-warning" />
                        </div>
                        <div>
                          <h2 className="text-sm font-semibold text-foreground">Payment Status</h2>
                          <p className="text-xs text-muted-foreground">Waiting for client payment</p>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div className="flex items-center justify-between p-3 bg-warning/5 rounded-lg border border-warning/20">
                          <div className="flex items-center space-x-2">
                            <div className="w-2 h-2 bg-warning rounded-full animate-pulse"></div>
                            <span className="text-sm font-medium text-warning">Awaiting Escrow Payment</span>
                          </div>
                          <Clock className="h-4 w-4 text-warning" />
                        </div>

                        <div className="text-xs text-muted-foreground space-y-1">
                          <p>• Client has 24 hours to pay into escrow</p>
                          <p>• You'll be notified once payment is secured</p>
                          <p>• Work can begin once payment is confirmed</p>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Contact Client */}
                  <section className="px-[5px]">
                    <div className="bg-background rounded-lg p-4 shadow-card border border-border">
                      <h2 className="text-sm font-semibold text-foreground mb-3">Contact Client</h2>

                      <div className="flex items-center space-x-3 mb-3">
                        {task.postedBy.avatar ? <Avatar className="w-12 h-12">
                            <AvatarImage src={task.postedBy.avatar} />
                            <AvatarFallback>{task.postedBy.name[0]}</AvatarFallback>
                          </Avatar> : <div className="w-12 h-12 rounded-full overflow-hidden bg-primary/10 flex items-center justify-center">
                            <User className="h-6 w-6 text-primary" />
                          </div>}
                        <div className="flex-1">
                          <p className="font-medium text-foreground">{task.postedBy.name}</p>
                          <div className="flex items-center text-xs text-muted-foreground">
                            <Star className="h-3 w-3 text-warning fill-warning mr-1" />
                            <span>4.9 (23 reviews)</span>
                            <span className="mx-2">•</span>
                            <span>Responds in 1 hour</span>
                          </div>
                        </div>
                        <div className="w-2 h-2 bg-success rounded-full"></div>
                      </div>

                      <Button className="w-full" onClick={() => setIsMessageSheetOpen(true)}>
                        <MessageSquare className="h-4 w-4 mr-2" />
                        Send Message
                      </Button>
                    </div>
                  </section>

                  {/* Other Offers */}
                  {otherBids && otherBids.length > 0 && <section className="px-[5px]">
                      <div className="bg-background rounded-lg p-4 shadow-card border border-border">
                        <div className="flex items-center justify-between mb-3">
                          <h2 className="text-sm font-semibold text-foreground">Other Offers ({totalBidCount - 1})</h2>
                          <button className="text-xs text-primary font-medium">View All</button>
                        </div>

                        <div className="space-y-2">
                          {otherBids.map(bid => <div key={bid.id} onClick={() => navigate(`/bid/${bid.id}?taskId=${task.id}`)} className="flex items-center justify-between p-3 bg-muted rounded-lg cursor-pointer hover:bg-muted/80 transition-colors">
                              <div className="flex items-center space-x-3">
                                <Avatar className="w-8 h-8">
                                  <AvatarImage src={bid.profiles?.avatar_url || ""} />
                                  <AvatarFallback>{bid.profiles?.first_name?.[0]}</AvatarFallback>
                                </Avatar>
                                <div>
                                  <p className="text-sm font-medium text-foreground">
                                    {bid.profiles?.first_name} {bid.profiles?.last_name}
                                  </p>
                                  <div className="flex items-center text-xs text-muted-foreground">
                                    <Star className="h-3 w-3 text-warning fill-warning mr-1" />
                                    <span>4.7</span>
                                  </div>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="text-sm font-bold text-foreground">R{bid.amount}</p>
                                <p className="text-xs text-muted-foreground">8 hours</p>
                              </div>
                            </div>)}
                        </div>
                      </div>
                    </section>}
                </main>

                {/* Bottom Actions */}
                <div className={cn(
                  "fixed bottom-0 left-0 right-0 bg-background border-t border-border p-4 z-50 md:hidden transition-transform duration-300",
                  isBottomBarVisible ? "translate-y-0" : "translate-y-full"
                )}>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
                      <span>Payment pending in escrow</span>
                      <span className="flex items-center">
                        <Shield className="h-3 w-3 text-success mr-1" />
                        TradeSafe Protected
                      </span>
                    </div>

                    <div className="flex space-x-2">
                      <Button variant="secondary" className="flex-1 h-12">
                        <AlertCircle className="h-4 w-4 mr-2" />
                        Need Help?
                      </Button>
                      <Button className="flex-1 h-12" onClick={() => setIsMessageSheetOpen(true)}>
                        <MessageSquare className="h-4 w-4 mr-2" />
                        Message Client
                      </Button>
                    </div>
                  </div>
                </div>
              </div>;
        }

        // View for CLIENT (task owner) when bid is accepted and awaiting payment
        if (isTaskOwner && task.status === "assigned" && escrowDetails?.status === "pending_deposit") {
          return <div className="min-h-screen bg-background pb-20 md:pb-8 pt-[57px] md:pt-0">
                <main className="pb-32 md:pb-0 md:max-w-7xl md:mx-auto md:px-6 md:py-8 space-y-2">
                  {/* Status Banner */}
                  <section className="px-[5px] md:px-0">
                    <div className="px-4 py-3 bg-warning/10 border border-warning/20 rounded-lg">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="w-2 h-2 bg-warning rounded-full animate-pulse"></div>
                          <span className="text-sm font-medium text-warning">Awaiting Your Payment</span>
                        </div>
                        <span className="text-xs text-muted-foreground">Offer accepted {task.timeAgo}</span>
                      </div>
                      <div className="mt-2 text-xs text-muted-foreground">
                        <Clock className="inline h-3 w-3 mr-1" />
                        {timeRemaining ? `Pay within ${timeRemaining} to secure your tasker` : "Pay now to secure your tasker"}
                      </div>
                    </div>
                  </section>

                  {/* Task Title Card */}
                  <section className="px-[5px] md:px-0">
                    <TaskTitleCard title={task.title} budget={task.budget} location={task.location} isRemote={task.isRemote} category={task.category} timeAgo={task.timeAgo} totalBidCount={totalBidCount} isAssigned={isTaskAssigned} />
                  </section>

                  {/* Task Description Card */}
                  <section className="px-[5px] md:px-0">
                    <TaskDescriptionCard description={task.description} />
                  </section>

                  {/* Assigned Tasker Card */}
                  {acceptedBid && acceptedBid.profiles && <section className="px-[5px] md:px-0">
                      <AssignedTaskerCard tasker={acceptedBid.profiles} bidAmount={acceptedBid.amount} bidMessage={acceptedBid.message} timeEstimate={(acceptedBid as any).time_estimate} onMessageClick={() => setIsMessageSheetOpen(true)} showMessageButton={true} title="Your Accepted Offer" etaDays={acceptedBid.eta_days} />
                    </section>}

                  {/* Task Photos Card */}
                  {task.photos && task.photos.length > 0 && <section className="px-[5px] md:px-0">
                      <TaskPhotosCard photos={task.photos} onPhotoClick={url => setSelectedImageUrl(url)} onShowAll={() => setIsPhotoGalleryOpen(true)} />
                    </section>}

                  {/* Payment Action */}
                  <section className="px-[5px] md:px-0">
                    <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                      <div className="flex items-center space-x-3 mb-3">
                        <div className="w-10 h-10 bg-warning/10 rounded-lg flex items-center justify-center flex-shrink-0">
                          <CreditCard className="h-4 w-4 text-warning" />
                        </div>
                        <div>
                          <h2 className="text-sm font-semibold text-foreground">Payment Required</h2>
                          <p className="text-xs text-muted-foreground">Secure your tasker with escrow payment</p>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="p-3 bg-warning/5 rounded-lg border border-warning/20">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium text-foreground">Total to Pay</span>
                            <span className="text-lg font-bold text-foreground">
                              R{escrowDetails?.amount || acceptedBid?.amount || 0}
                            </span>
                          </div>
                        </div>

                        <div className="text-xs text-muted-foreground space-y-1">
                          <div className="flex items-center">
                            <Shield className="h-3 w-3 text-success mr-2" />
                            <span>TradeSafe escrow protection</span>
                          </div>
                          <div className="flex items-center">
                            <Clock className="h-3 w-3 text-primary mr-2" />
                            <span>Payment released only when work is completed</span>
                          </div>
                          <div className="flex items-center">
                            <ArrowLeft className="h-3 w-3 text-primary mr-2" />
                            <span>Full refund if work isn't satisfactory</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Other Offers */}
                  {otherBids && otherBids.length > 0 && <section className="px-[5px] md:px-0 py-2 md:py-0">
                      <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                        <div className="flex items-center justify-between mb-3">
                          <h2 className="text-sm md:text-base font-semibold text-foreground">
                            Other Offers ({totalBidCount - 1})
                          </h2>
                          <button className="text-xs text-primary font-medium hover:underline" onClick={() => setBidsExpanded(true)}>
                            View All
                          </button>
                        </div>

                        <div className="space-y-2">
                          {otherBids.slice(0, 3).map(bid => <div key={bid.id} onClick={() => navigate(`/bid/${bid.id}?taskId=${task.id}`)} className="flex items-center justify-between p-2.5 bg-muted rounded-lg cursor-pointer hover:bg-muted/80 transition-colors">
                              <div className="flex items-center space-x-2.5">
                                <Avatar className="w-8 h-8 flex-shrink-0">
                                  <AvatarImage src={bid.profiles?.avatar_url || ""} />
                                  <AvatarFallback>
                                    {bid.profiles?.first_name?.[0]}
                                    {bid.profiles?.last_name?.[0]}
                                  </AvatarFallback>
                                </Avatar>
                                <div className="min-w-0">
                                  <p className="text-xs md:text-sm font-medium text-foreground truncate">
                                    {bid.profiles?.first_name} {bid.profiles?.last_name}
                                  </p>
                                  <div className="flex items-center text-xs text-muted-foreground">
                                    <Star className="h-3 w-3 text-warning mr-1 fill-warning" />
                                    <span>
                                      {bid.profiles?.rating ? `${Number(bid.profiles.rating).toFixed(1)}` : "New"}
                                    </span>
                                  </div>
                                </div>
                              </div>
                              <div className="text-right flex-shrink-0">
                                <p className="text-xs md:text-sm font-bold text-foreground">R{bid.amount}</p>
                              </div>
                            </div>)}
                        </div>
                      </div>
                    </section>}
                </main>

                {/* Fixed Bottom Action Bar */}
                <div className={cn(
                  "fixed bottom-0 left-0 right-0 bg-card border-t border-border p-4 z-50 md:hidden transition-transform duration-300",
                  isBottomBarVisible ? "translate-y-0" : "translate-y-full"
                )}>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>Secure escrow payment</span>
                      <span className="flex items-center text-success">
                        <Shield className="h-3 w-3 mr-1" />
                        Protected
                      </span>
                    </div>

                    <div className="flex space-x-2">
                      <Dialog open={isCancelDialogOpen} onOpenChange={setIsCancelDialogOpen}>
                        <DialogTrigger asChild>
                          <Button variant="outline" className="flex-1 h-12">
                            <X className="mr-2 h-4 w-4" />
                            Cancel
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Cancel Task</DialogTitle>
                            <DialogDescription>Provide a reason for cancellation</DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4">
                            <Textarea placeholder="Reason for cancellation..." value={cancelReason} onChange={e => setCancelReason(e.target.value)} className="min-h-[100px]" />
                            <div className="flex space-x-2">
                              <Button variant="outline" onClick={() => setIsCancelDialogOpen(false)} className="flex-1">
                                Go Back
                              </Button>
                              <Button variant="destructive" onClick={handleCancelTask} disabled={!cancelReason.trim() || cancelTask.isPending} className="flex-1">
                                {cancelTask.isPending ? <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Cancelling...
                                  </> : "Confirm"}
                              </Button>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                      <Button className="flex-1 h-12" onClick={handlePayNow} disabled={processingBid || getPaymentLink.isPending}>
                        {processingBid || getPaymentLink.isPending ? <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Processing...
                          </> : <>
                            <CreditCard className="mr-2 h-4 w-4" />
                            Pay R{escrowDetails?.amount || acceptedBid?.amount || 0}
                          </>}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>;
        }

        // ====================
        // FUNDED/DEPOSITED STATUS - Tasker View (Ready to Start)
        // ====================
        if (isAcceptedTasker && (task.status === "funded" || task.status === "assigned" && escrowDetails?.status === "escrow_funded")) {
          const taskerEarnings = acceptedBid ? acceptedBid.amount * (1 - platformFeePercent / 100) : 0;
          const platformFee = acceptedBid ? acceptedBid.amount * (platformFeePercent / 100) : 0;
          return <div className="min-h-screen bg-background pb-32 md:pb-8 pt-[57px] md:pt-0">
                <main className="md:max-w-7xl md:mx-auto md:px-6 md:py-8">
                  {/* Status Banner Card */}
                  <section className="px-[5px] md:px-0 py-2 md:py-0">
                    <Card className="bg-success/5 border-success/20">
                      <div className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div className="w-2 h-2 bg-success rounded-full animate-pulse"></div>
                            <span className="text-sm font-medium text-success">Ready to Start</span>
                          </div>
                          <span className="text-xs text-muted-foreground">Payment secured</span>
                        </div>
                        <div className="mt-2 text-xs text-foreground">
                          <Shield className="inline h-3 w-3 mr-1 text-success" />
                          Client payment is safely held in escrow
                        </div>
                      </div>
                    </Card>
                  </section>

                  {/* Task Hero */}
                  <section className="px-[5px]">
                    <TaskTitleCard title={task.title} budget={`R${acceptedBid?.amount || task.budget}`} location={task.location} isRemote={task.isRemote} category={task.category} timeAgo={task.timeAgo} totalBidCount={totalBidCount} isAssigned={isTaskAssigned} />
                  </section>

                  {/* Task Description Card */}
                  <section className="px-4 md:py-0">
                    <TaskDescriptionCard description={task.description} />
                  </section>

                  {/* Task Photos Card */}
                  {task.photos && task.photos.length > 0 && <section className="px-4 md:py-0">
                      <TaskPhotosCard photos={task.photos} onPhotoClick={url => setSelectedImageUrl(url)} onShowAll={() => setIsPhotoGalleryOpen(true)} />
                    </section>}

                  {/* Task Location Card */}
                  {!task.isRemote && (
                    <section className="px-[5px] md:px-0">
                      <TaskLocationCard location={task.location} mapUrl={task.mapUrl} />
                    </section>
                  )}

                  {/* Your Offer Reminder */}
                  {acceptedBid && <section className="px-[5px]">
                      <Card className="bg-card border-border">
                        <CardHeader className="pb-3">
                          <div className="flex items-center justify-between">
                            <CardTitle className="text-sm font-semibold text-foreground">Your Accepted Offer</CardTitle>
                            <Badge className="bg-success/10 text-success border-success/20">
                              <Check className="h-3 w-3 mr-1" />
                              Accepted
                            </Badge>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                            <span className="text-sm text-muted-foreground">Offer Amount</span>
                            <span className="text-xl font-bold text-foreground">R{acceptedBid.amount}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground">Estimated Duration</span>
                            <span className="text-sm font-semibold text-foreground">
                              {acceptedBid.eta_days} {acceptedBid.eta_days === 1 ? "day" : "days"}
                            </span>
                          </div>
                          {acceptedBid.message && <div className="pt-3 border-t border-border">
                              <p className="text-xs font-medium text-muted-foreground mb-2">Your Message</p>
                              <p className="text-sm text-foreground leading-relaxed">{acceptedBid.message}</p>
                            </div>}
                        </CardContent>
                      </Card>
                    </section>}

                  {/* Earnings Summary */}
                  <section className="px-[5px]">
                    <div className="bg-gradient-to-r from-success/10 to-success/5 rounded-lg p-4 border border-success/20">
                      <div className="flex items-center justify-between mb-3">
                        <h2 className="font-semibold text-foreground">Your Earnings</h2>
                        <span className="px-2 py-1 bg-success/20 text-success text-xs font-medium rounded-full">
                          <Check className="inline h-3 w-3 mr-1" />
                          Secured
                        </span>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">Task amount</span>
                          <span className="text-lg font-bold text-foreground">R{acceptedBid?.amount || 0}</span>
                        </div>
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>Platform fee ({platformFeePercent}%)</span>
                          <span>-R{platformFee.toFixed(2)}</span>
                        </div>
                        <div className="flex items-center justify-between text-sm font-medium text-success pt-2 border-t border-success/20">
                          <span>You'll receive</span>
                          <span className="text-lg">R{taskerEarnings.toFixed(2)}</span>
                        </div>
                      </div>

                      <div className="mt-2 p-2 bg-muted/50 rounded-lg">
                        <div className="flex items-center text-xs text-muted-foreground">
                          <AlertCircle className="h-3 w-3 mr-2 text-primary" />
                          <span>Payment released when client approves completion</span>
                        </div>
                      </div>
                    </div>
                  </section>
                </main>

                {/* Bottom Actions */}
                <div className={cn(
                  "fixed bottom-0 left-0 right-0 bg-card border-t border-border p-4 z-50 md:hidden transition-transform duration-300",
                  isBottomBarVisible ? "translate-y-0" : "translate-y-full"
                )}>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
                      <span>Payment secured • You'll earn R{taskerEarnings.toFixed(2)}</span>
                      <span className="flex items-center text-success">
                        <Shield className="h-3 w-3 mr-1" />
                        Protected
                      </span>
                    </div>

                    <div className="flex space-x-2">
                      <Button variant="outline" size="icon" className="w-12 h-12 bg-gray-100" onClick={() => setIsMessageSheetOpen(true)}>
                        <MessageSquare className="h-5 w-5" />
                      </Button>
                      <Button className="flex-1 h-12 bg-success text-white" onClick={handleStartTask} disabled={isStartingTask}>
                        {isStartingTask ? <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Starting...
                          </> : <>
                            <CheckCircle className="h-4 w-4 mr-2" />
                            Start Task
                          </>}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>;
        }

        // ====================
        // IN PROGRESS STATUS - Tasker View
        // ====================
        if (isAcceptedTasker && task.status === "in_progress") {
          const taskerEarnings = acceptedBid ? acceptedBid.amount * (1 - platformFeePercent / 100) : 0;
          const platformFee = acceptedBid ? acceptedBid.amount * (platformFeePercent / 100) : 0;
          return <div className="min-h-screen bg-background pb-32 md:pb-8 pt-[57px] md:pt-0">
                <main className="space-y-2 md:max-w-7xl md:mx-auto md:px-6 md:py-8">
                  {/* Status Banner Card */}
                  <section className="px-[5px] md:px-0">
                    <Card className="bg-primary/5 border-primary/20">
                      <div className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div className="w-2 h-2 bg-primary rounded-full animate-pulse"></div>
                            <span className="text-sm font-medium text-primary">In Progress</span>
                          </div>
                          <span className="text-xs text-muted-foreground">Payment secured</span>
                        </div>
                        <div className="mt-2 text-xs text-foreground">
                          <Shield className="inline h-3 w-3 mr-1 text-success" />
                          Client payment is safely held in escrow
                        </div>
                      </div>
                    </Card>
                  </section>

                  {/* Combined Task Info Card */}
                  <section className="px-[5px] md:px-0">
                    <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                      {/* Task Title Section */}
                      <div className="mb-3">
                        <TaskTitleCard title={task.title} budget={`R${acceptedBid?.amount || task.budget}`} location={task.location} isRemote={task.isRemote} category={task.category} timeAgo={task.timeAgo} totalBidCount={totalBidCount} isAssigned={isTaskAssigned} />
                      </div>
                      
                      {/* Task Description Section */}
                      <div className="pt-3 border-t border-border mb-3">
                        <TaskDescriptionCard description={task.description} />
                      </div>
                      
                      {/* Task Photos Section */}
                      {task.photos && task.photos.length > 0 && (
                        <div className="pt-3 border-t border-border mb-3">
                          <TaskPhotosCard photos={task.photos} onPhotoClick={photo => setSelectedImageUrl(photo)} onShowAll={() => setIsPhotoGalleryOpen(true)} />
                        </div>
                      )}
                      
                      {/* Posted By Section */}
                      {task.postedBy && (
                        <div className="pt-3 border-t border-border">
                          <div className="flex items-center space-x-2">
                            <Avatar className="w-8 h-8 flex-shrink-0">
                              <AvatarImage src={task.postedBy.avatar} alt={task.postedBy.name} />
                              <AvatarFallback className="text-xs">
                                {task.postedBy.name.split(' ').map(n => n.charAt(0)).join('').slice(0, 2).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="text-xs font-medium text-foreground">Posted by {task.postedBy.name}</p>
                              <div className="flex items-center text-xs text-muted-foreground">
                                <User className="mr-1 h-3 w-3" />
                                <span>Client</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </section>

                  {/* Task Location Card */}
                  {!task.isRemote && (
                    <section className="px-[5px] md:px-0">
                      <TaskLocationCard location={task.location} mapUrl={task.mapUrl} />
                    </section>
                  )}

                  {/* Your Bid Reminder */}
                  {acceptedBid && <section className="px-[5px]">
                      <Card className="bg-card border-border">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-sm font-semibold text-foreground">Your Accepted Bid</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                            <span className="text-sm text-muted-foreground">Bid Amount</span>
                            <span className="text-xl font-bold text-foreground">R{acceptedBid.amount}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground">Estimated Duration</span>
                            <span className="text-sm font-semibold text-foreground">
                              {acceptedBid.eta_days} {acceptedBid.eta_days === 1 ? "day" : "days"}
                            </span>
                          </div>
                          {acceptedBid.message && <div className="pt-3 border-t border-border">
                              <p className="text-xs font-medium text-muted-foreground mb-2">Your Message</p>
                              <p className="text-sm text-foreground leading-relaxed">{acceptedBid.message}</p>
                            </div>}
                        </CardContent>
                      </Card>
                    </section>}

                  {/* Earnings Summary */}
                  <section className="px-[5px]">
                    <div className="bg-gradient-to-r from-success/10 to-success/5 rounded-lg p-4 border border-success/20">
                      <div className="flex items-center justify-between mb-3">
                        <h2 className="font-semibold text-foreground">Your Earnings</h2>
                        <span className="px-2 py-1 bg-success/20 text-success text-xs font-medium rounded-full">
                          <Check className="inline h-3 w-3 mr-1" />
                          Secured
                        </span>
                      </div>

                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">Task amount</span>
                          <span className="text-lg font-bold text-foreground">R{acceptedBid?.amount || 0}</span>
                        </div>
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>Platform fee ({platformFeePercent}%)</span>
                          <span>-R{platformFee.toFixed(2)}</span>
                        </div>
                        <div className="flex items-center justify-between text-sm font-medium text-success pt-2 border-t border-success/20">
                          <span>You'll receive</span>
                          <span className="text-lg">R{taskerEarnings.toFixed(2)}</span>
                        </div>
                      </div>

                      <div className="mt-3 p-2 bg-muted/50 rounded-lg">
                        <div className="flex items-center text-xs text-foreground">
                          <AlertCircle className="h-3 w-3 mr-2 text-primary" />
                          <span>Payment released when client approves completion</span>
                        </div>
                      </div>
                    </div>
                  </section>
                </main>

                {/* Bottom Actions */}
                <div className={cn(
                  "fixed bottom-0 left-0 right-0 bg-card border-t border-border p-4 z-50 md:hidden transition-transform duration-300",
                  isBottomBarVisible ? "translate-y-0" : "translate-y-full"
                )}>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
                      <span>Payment secured • You'll earn R{taskerEarnings.toFixed(2)}</span>
                      <span className="flex items-center text-success">
                        <Shield className="h-3 w-3 mr-1" />
                        Protected
                      </span>
                    </div>

                    <div className="flex space-x-2">
                      <Button variant="outline" size="icon" className="w-12 h-12 bg-gray-100" onClick={() => setIsMessageSheetOpen(true)}>
                        <MessageSquare className="h-5 w-5" />
                      </Button>
                      <Button className="flex-1 h-12 bg-primary text-white" onClick={() => setIsEvidenceModalOpen(true)}>
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Request Completion
                      </Button>
                    </div>
                  </div>
                </div>
              </div>;
        }

        // ====================
        // IN PROGRESS STATUS - Client View
        // ====================
        if (isTaskOwner && task.status === "in_progress") {
          return <div className="min-h-screen bg-background pb-20 md:pb-8 pt-[57px] md:pt-0">
                <main className="space-y-2 md:max-w-7xl md:mx-auto md:px-6 md:py-8">
                  {/* Status Banner */}
                  <section className="px-[5px] md:px-0">
                    <Card className="bg-primary/5 border-primary/20">
                      <div className="p-4">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center space-x-3">
                            <div className="w-2 h-2 bg-primary rounded-full animate-pulse"></div>
                            <span className="text-sm font-medium text-primary">In Progress</span>
                          </div>
                          <span className="text-xs text-muted-foreground">{task.timeAgo}</span>
                        </div>
                        <p className="text-xs text-foreground mt-2">
                          <Hammer className="inline h-3 w-3 mr-1" />
                          Your tasker is working on this task
                        </p>
                      </div>
                    </Card>
                  </section>

                  <div className="flex flex-col gap-2">
                    {/* Combined Task Info Card */}
                    <section className="px-[5px] md:px-0">
                      <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                        {/* Task Title Section */}
                        <div className="mb-3">
                          <TaskTitleCard title={task.title} budget={task.budget} location={task.location} isRemote={task.isRemote} category={task.category} timeAgo={task.timeAgo} totalBidCount={totalBidCount} isAssigned={isTaskAssigned} />
                        </div>
                        
                        {/* Task Description Section */}
                        <div className="pt-3 border-t border-border mb-3">
                          <TaskDescriptionCard description={task.description} />
                        </div>
                        
                        {/* Task Photos Section */}
                        {task.photos && task.photos.length > 0 && (
                          <div className="pt-3 border-t border-border mb-3">
                            <TaskPhotosCard photos={task.photos} onPhotoClick={url => setSelectedImageUrl(url)} onShowAll={() => setIsPhotoGalleryOpen(true)} />
                          </div>
                        )}
                        
                        {/* Posted By Section */}
                        {task.postedBy && (
                          <div className="pt-3 border-t border-border">
                            <div className="flex items-center space-x-2">
                              <Avatar className="w-8 h-8 flex-shrink-0">
                                <AvatarImage src={task.postedBy.avatar} alt={task.postedBy.name} />
                                <AvatarFallback className="text-xs">
                                  {task.postedBy.name.split(' ').map(n => n.charAt(0)).join('').slice(0, 2).toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="text-xs font-medium text-foreground">Posted by {task.postedBy.name}</p>
                                <div className="flex items-center text-xs text-muted-foreground">
                                  <User className="mr-1 h-3 w-3" />
                                  <span>Client</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </section>

                    {/* Task Location Card */}
                    {!task.isRemote && (
                      <section className="px-[5px] md:px-0">
                        <TaskLocationCard location={task.location} mapUrl={task.mapUrl} />
                      </section>
                    )}

                    {/* Assigned Tasker Card */}
                    {acceptedBid && acceptedBid.profiles && <section className="px-[5px] md:px-0">
                        <AssignedTaskerCard tasker={acceptedBid.profiles} bidAmount={acceptedBid.amount} bidMessage={acceptedBid.message} timeEstimate={(acceptedBid as any).time_estimate} onMessageClick={() => setIsMessageSheetOpen(true)} showMessageButton={true} title="Your Accepted Bid" etaDays={acceptedBid.eta_days} />
                      </section>}
                  </div>
                </main>

                {/* Fixed Bottom Button */}
                <div className={cn(
                  "fixed bottom-0 left-0 right-0 bg-card border-t border-border p-4 z-50 md:hidden transition-transform duration-300",
                  isBottomBarVisible ? "translate-y-0" : "translate-y-full"
                )}>
                  <div className="space-y-2">
                    <Button className="w-full h-11 bg-primary text-white" onClick={() => navigate(`/messages?taskId=${task.id}`)}>
                      <MessageSquare className="mr-2 h-5 w-5" />
                      Message {acceptedBid?.profiles?.first_name || "Tasker"}
                    </Button>
                    <p className="text-[10px] text-muted-foreground text-center flex items-center justify-center gap-1">
                      <Shield className="h-3 w-3 flex-shrink-0 text-success" />
                      <span>Payment secured • Funds protected until completion</span>
                    </p>
                  </div>
                </div>
              </div>;
        }

        // ====================
        // ISSUE RAISED STATUS - Client View
        // ====================
        if (isTaskOwner && task.status === "issue_raised") {
          const pendingAmendment = amendments?.find(a => a.status === "pending");
          return <div className="min-h-screen bg-background pb-32 md:pb-8 pt-[57px] md:pt-0">
                <main className="space-y-2 md:max-w-7xl md:mx-auto md:px-6 md:py-8">
                  {/* Status Card */}
                  <section className="px-[5px]">
                    <Card className="bg-primary/5 border-primary/20">
                      <div className="p-4">
                        <div className="flex items-start gap-3">
                          <div className="bg-primary/10 p-2 rounded-lg">
                            <Clock className="h-5 w-5 text-primary" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-gray-900 mb-1">Amendment Requested</p>
                            <p className="text-sm text-gray-600">
                              You've requested changes to the completed work. The tasker will review your request and
                              respond.
                            </p>
                          </div>
                        </div>
                      </div>
                    </Card>
                  </section>

                  {/* Combined Task Info Card */}
                  <section className="px-[5px] md:px-0">
                    <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                      {/* Task Title Section */}
                      <div className="mb-3">
                        <TaskTitleCard title={task.title} budget={task.budget} location={task.location} isRemote={task.isRemote} category={task.category} timeAgo={task.timeAgo} totalBidCount={totalBidCount} isAssigned={isTaskAssigned} />
                      </div>
                      
                      {/* Task Description Section */}
                      <div className="pt-3 border-t border-border mb-3">
                        <TaskDescriptionCard description={task.description} />
                      </div>
                      
                      {/* Task Photos Section */}
                      {task.photos && task.photos.length > 0 && (
                        <div className="pt-3 border-t border-border mb-3">
                          <TaskPhotosCard photos={task.photos} onPhotoClick={url => setSelectedImageUrl(url)} onShowAll={() => setIsPhotoGalleryOpen(true)} />
                        </div>
                      )}
                      
                      {/* Posted By Section */}
                      {task.postedBy && (
                        <div className="pt-3 border-t border-border">
                          <div className="flex items-center space-x-2">
                            <Avatar className="w-8 h-8 flex-shrink-0">
                              <AvatarImage src={task.postedBy.avatar} alt={task.postedBy.name} />
                              <AvatarFallback className="text-xs">
                                {task.postedBy.name.split(' ').map(n => n.charAt(0)).join('').slice(0, 2).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="text-xs font-medium text-foreground">Posted by {task.postedBy.name}</p>
                              <div className="flex items-center text-xs text-muted-foreground">
                                <User className="mr-1 h-3 w-3" />
                                <span>Client</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </section>

                  {/* Assigned Tasker Card */}
                  {acceptedBid && acceptedBid.profiles && <section className="px-[5px] md:px-0">
                      <AssignedTaskerCard tasker={acceptedBid.profiles} bidAmount={acceptedBid.amount} bidMessage={acceptedBid.message} timeEstimate={(acceptedBid as any).time_estimate} onMessageClick={() => setIsMessageSheetOpen(true)} showMessageButton={true} title="Your Accepted Bid" etaDays={acceptedBid.eta_days} />
                    </section>}

                  {/* Work Submitted by Tasker */}
                  <section className="px-[5px]">
                    <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                      <div className="flex items-center gap-2 mb-2">
                        <CheckCircle2 className="h-5 w-5 text-success" />
                        <h2 className="font-semibold text-foreground">Work Submitted by Tasker</h2>
                      </div>

                      {(() => {
                    const completionEvidence = Array.isArray((task as any).completion_evidence) ? (task as any).completion_evidence : [];
                    if (completionEvidence.length > 0) {
                      const notes = completionEvidence.find((e: any) => e.type === "notes");
                      const files = completionEvidence.filter((e: any) => e.type === "file");
                      return <div className="p-4 bg-muted rounded-lg space-y-2">
                              {notes?.content && <div>
                                  <p className="text-sm font-medium mb-1">Completion Notes:</p>
                                  <p className="text-sm text-gray-600 whitespace-pre-wrap">{notes.content}</p>
                                </div>}

                              {files.length > 0 && <div>
                                  <p className="text-sm font-medium mb-2">Evidence photos:</p>
                                  {(() => {
                            const imageFiles = files.filter((f: any) => /\.(jpg|jpeg|png|gif|webp)$/i.test(f.url));
                            const photoCount = imageFiles.length;
                            if (photoCount === 0) return null;
                            const handlePhotoClick = () => {
                              setEvidencePhotos(imageFiles.map((f: any) => f.url));
                              setIsEvidenceGalleryOpen(true);
                            };
                            if (photoCount === 1) {
                              return <div className="w-full aspect-[16/9] overflow-hidden bg-muted cursor-pointer" onClick={handlePhotoClick}>
                                          <img src={imageFiles[0].url} alt="Evidence" className="w-full h-full object-cover" />
                                        </div>;
                            }
                            if (photoCount === 2) {
                              return <div className="grid grid-cols-2 gap-1">
                                          {imageFiles.map((file: any, idx: number) => <div key={idx} className="aspect-square overflow-hidden bg-muted cursor-pointer" onClick={handlePhotoClick}>
                                              <img src={file.url} alt={`Evidence ${idx + 1}`} className="w-full h-full object-cover" />
                                            </div>)}
                                        </div>;
                            }
                            if (photoCount === 3) {
                              return <div className="space-y-1">
                                          <div className="grid grid-cols-2 gap-1">
                                            {imageFiles.slice(0, 2).map((file: any, idx: number) => <div key={idx} className="aspect-square overflow-hidden bg-muted cursor-pointer" onClick={handlePhotoClick}>
                                                <img src={file.url} alt={`Evidence ${idx + 1}`} className="w-full h-full object-cover" />
                                              </div>)}
                                          </div>
                                          <div className="w-full aspect-[2/1] overflow-hidden bg-muted cursor-pointer" onClick={handlePhotoClick}>
                                            <img src={imageFiles[2].url} alt="Evidence 3" className="w-full h-full object-cover" />
                                          </div>
                                        </div>;
                            }
                            if (photoCount === 4) {
                              return <div className="grid grid-cols-2 gap-1">
                                          {imageFiles.map((file: any, idx: number) => <div key={idx} className="aspect-square overflow-hidden bg-muted cursor-pointer" onClick={handlePhotoClick}>
                                              <img src={file.url} alt={`Evidence ${idx + 1}`} className="w-full h-full object-cover" />
                                            </div>)}
                                        </div>;
                            }
                            return null;
                          })()}
                                </div>}
                            </div>;
                    }
                    return <p className="text-sm text-gray-500">No evidence provided</p>;
                  })()}
                    </div>
                  </section>

                  {/* Amendment Request Details */}
                  {pendingAmendment && <section className="px-[5px]">
                      <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                        <div className="flex items-center gap-2 mb-2">
                          <FileText className="h-5 w-5 text-primary" />
                          <h2 className="font-semibold text-foreground">Your Amendment Request</h2>
                        </div>

                        <div className="space-y-2">
                          <div className="p-3 bg-muted rounded-lg">
                            <p className="text-xs font-medium text-muted-foreground mb-1">Category</p>
                            <p className="text-sm text-gray-900">
                              {pendingAmendment.reason_category.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase())}
                            </p>
                          </div>

                          <div className="p-3 bg-muted rounded-lg">
                            <p className="text-xs font-medium text-gray-500 mb-1">Details</p>
                            <p className="text-sm text-gray-900 whitespace-pre-wrap">
                              {pendingAmendment.reason_details}
                            </p>
                          </div>

                          {pendingAmendment.proposed_changes && <div className="p-3 bg-muted rounded-lg">
                              <p className="text-xs font-medium text-gray-500 mb-1">Proposed Changes</p>
                              <p className="text-sm text-gray-900 whitespace-pre-wrap">
                                {pendingAmendment.proposed_changes}
                              </p>
                            </div>}

                          {pendingAmendment.proposed_refund && acceptedBid && <div className="p-3 bg-primary/5 rounded-lg border border-primary/20">
                              <p className="text-xs font-medium text-gray-500 mb-3">Payment Breakdown</p>
                              <div className="space-y-2">
                                <div className="flex justify-between text-sm">
                                  <span className="text-gray-600">Originally Agreed Budget</span>
                                  <span className="font-medium text-gray-900">R{acceptedBid.amount}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                  <span className="text-gray-600">Proposed Refund</span>
                                  <span className="font-medium text-red-600">-R{pendingAmendment.proposed_refund}</span>
                                </div>
                                <Separator />
                                <div className="flex justify-between">
                                  <span className="text-sm font-semibold text-gray-900">New Total</span>
                                  <span className="text-lg font-bold text-primary">
                                    R
                                    {(Number(acceptedBid.amount) - Number(pendingAmendment.proposed_refund)).toFixed(2)}
                                  </span>
                                </div>
                              </div>
                            </div>}

                          <div className="p-3 bg-warning/5 rounded-lg flex items-center gap-2">
                            <AlertCircle className="h-4 w-4 text-warning" />
                            <p className="text-xs text-gray-600">
                              Waiting for tasker response. Created{" "}
                              {formatDistanceToNow(new Date(pendingAmendment.created_at), {
                          addSuffix: true
                        })}
                              .
                            </p>
                          </div>
                        </div>
                      </div>
                    </section>}

                  {/* Your Tasker */}
                  {acceptedBid && acceptedBid.profiles && <section className="px-[5px]">
                      <AssignedTaskerCard tasker={acceptedBid.profiles} bidAmount={acceptedBid.amount} bidMessage={acceptedBid.message} timeEstimate={acceptedBid.eta_days ? `${acceptedBid.eta_days} ${acceptedBid.eta_days === 1 ? "day" : "days"}` : undefined} onMessageClick={() => setIsMessageSheetOpen(true)} showMessageButton={true} title="Your Accepted Bid" etaDays={acceptedBid.eta_days} />
                    </section>}

                  {/* Description */}
                  <section className="px-[5px]">
                    <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                      <h2 className="font-semibold text-foreground mb-2">Description</h2>
                      <p className="text-sm text-muted-foreground whitespace-pre-wrap">{task.description}</p>
                    </div>
                  </section>
                </main>

                {/* Bottom Actions */}
                <div className={cn(
                  "fixed bottom-0 left-0 right-0 bg-background border-t p-4 z-50 md:hidden transition-transform duration-300",
                  isBottomBarVisible ? "translate-y-0" : "translate-y-full"
                )}>
                  <div className="space-y-2">
                    <Button variant="outline" className="w-full h-11" onClick={() => setIsMessageSheetOpen(true)}>
                      <MessageSquare className="h-4 w-4 mr-2" />
                      Message {acceptedBid?.profiles?.first_name || "Tasker"}
                    </Button>
                    <p className="text-[10px] text-muted-foreground text-center flex items-center justify-center gap-1">
                      <Shield className="h-3 w-3 flex-shrink-0 text-success" />
                      <span>Issue being resolved • Tasker is responding</span>
                    </p>
                  </div>
                </div>
              </div>;
        }

        // ====================
        // AMENDMENT APPROVED STATUS - Client View
        // ====================
        if (isTaskOwner && task.status === "amendment_approved") {
          const approvedAmendment = amendments?.find(a => a.status === "amendment_approved");
          const newAmount = approvedAmendment?.proposed_refund ? acceptedBid?.amount - approvedAmendment.proposed_refund : acceptedBid?.amount;
          const refundAmount = approvedAmendment?.proposed_refund || 0;
          return <div className="min-h-screen bg-background pb-32 md:pb-8 pt-[57px] md:pt-0">
                <main className="space-y-2 md:max-w-7xl md:mx-auto md:px-6 md:py-8">
                  {/* Status Card */}
                  <section className="px-[5px]">
                    <Card className="bg-success/5 border-success/20">
                      <div className="p-4">
                        <div className="flex items-start gap-3">
                          <div className="bg-success/10 p-2 rounded-lg">
                            <CheckCircle2 className="h-5 w-5 text-success" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-gray-900 mb-1">Amendment Approved</p>
                            <p className="text-sm text-gray-600">
                              The tasker has approved your amendment request. The task price has been adjusted.
                            </p>
                          </div>
                        </div>
                      </div>
                    </Card>
                  </section>

                  {/* Task Title Card */}
                  <section className="px-[5px]">
                    <TaskTitleCard title={task.title} budget={task.budget} location={task.location} isRemote={task.isRemote} category={task.category} timeAgo={task.timeAgo} totalBidCount={totalBidCount} isAssigned={isTaskAssigned} />
                  </section>

                  {/* Task Description Card */}
                  <section className="px-[5px]">
                    <TaskDescriptionCard description={task.description} />
                  </section>

                  {/* Assigned Tasker Card */}
                  {acceptedBid && acceptedBid.profiles && <section className="px-[5px]">
                      <AssignedTaskerCard tasker={acceptedBid.profiles} bidAmount={acceptedBid.amount} bidMessage={acceptedBid.message} timeEstimate={(acceptedBid as any).time_estimate} onMessageClick={() => setIsMessageSheetOpen(true)} showMessageButton={true} title="Your Accepted Bid" etaDays={acceptedBid.eta_days} />
                    </section>}

                  {/* Task Photos Card */}
                  {task.photos && task.photos.length > 0 && <section className="px-[5px]">
                      <TaskPhotosCard photos={task.photos} onPhotoClick={url => setSelectedImageUrl(url)} onShowAll={() => setIsPhotoGalleryOpen(true)} />
                    </section>}

                  {/* Amendment Details */}
                  {approvedAmendment && <section className="px-[5px]">
                      <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                        <div className="flex items-center gap-2 mb-2">
                          <CheckCircle2 className="h-5 w-5 text-success" />
                          <h2 className="font-semibold text-foreground">Amendment Details</h2>
                        </div>

                        <div className="space-y-2">
                          <div className="p-3 bg-muted rounded-lg">
                            <p className="text-xs font-medium text-muted-foreground mb-1">Reason</p>
                            <p className="text-sm text-gray-900">
                              {approvedAmendment.reason_category.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase())}
                            </p>
                          </div>

                          <div className="p-3 bg-muted rounded-lg">
                            <p className="text-xs font-medium text-gray-500 mb-1">Details</p>
                            <p className="text-sm text-gray-900 whitespace-pre-wrap">
                              {approvedAmendment.reason_details}
                            </p>
                          </div>

                          {approvedAmendment.proposed_changes && <div className="p-3 bg-muted rounded-lg">
                              <p className="text-xs font-medium text-gray-500 mb-1">Agreed Changes</p>
                              <p className="text-sm text-gray-900 whitespace-pre-wrap">
                                {approvedAmendment.proposed_changes}
                              </p>
                            </div>}

                          {approvedAmendment.tasker_response && <div className="p-3 bg-success/5 rounded-lg border border-success/20">
                              <p className="text-xs font-medium text-gray-500 mb-1">Tasker's Response</p>
                              <p className="text-sm text-gray-900 whitespace-pre-wrap">
                                {approvedAmendment.tasker_response}
                              </p>
                            </div>}

                          {refundAmount > 0 && <div className="p-3 bg-success/5 rounded-lg border border-success/20">
                              <p className="text-xs font-medium text-gray-500 mb-3">Updated Payment</p>
                              <div className="space-y-2">
                                <div className="flex justify-between text-sm">
                                  <span className="text-gray-600">Originally Agreed Budget:</span>
                                  <span className="text-gray-900">R{acceptedBid?.amount}</span>
                                </div>
                                <div className="flex justify-between text-sm text-success">
                                  <span>Refund:</span>
                                  <span>-R{refundAmount}</span>
                                </div>
                                <div className="flex justify-between text-base font-semibold pt-2 border-t border-success/20">
                                  <span className="text-gray-900">New Amount:</span>
                                  <span className="text-success">R{newAmount}</span>
                                </div>
                              </div>
                            </div>}
                        </div>
                      </div>
                    </section>}

                  {/* Task Description */}
                  <section className="px-[5px]">
                    <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                      <h2 className="font-semibold text-foreground mb-2">Task Description</h2>
                      <p className="text-muted-foreground whitespace-pre-wrap">{task.description}</p>
                    </div>
                  </section>

                  {/* Your Tasker */}
                  {acceptedBid && acceptedBid.profiles && <section className="px-[5px]">
                      <AssignedTaskerCard tasker={acceptedBid.profiles} bidAmount={acceptedBid.amount} bidMessage={acceptedBid.message} timeEstimate={acceptedBid.eta_days ? `${acceptedBid.eta_days} ${acceptedBid.eta_days === 1 ? "day" : "days"}` : undefined} onMessageClick={() => setIsMessageSheetOpen(true)} showMessageButton={true} title="Your Accepted Bid" etaDays={acceptedBid.eta_days} />
                    </section>}
                </main>

                {/* Bottom Actions */}
                <div className={cn(
                  "fixed bottom-0 left-0 right-0 bg-background border-t p-4 z-50 md:hidden transition-transform duration-300",
                  isBottomBarVisible ? "translate-y-0" : "translate-y-full"
                )}>
                  <div className="flex items-center justify-between text-xs text-muted-foreground mb-3">
                    <span>Amendment approved • Task will continue</span>
                    <span className="flex items-center text-success">
                      <Shield className="h-3 w-3 mr-1" />
                      Protected
                    </span>
                  </div>
                  <Button className="w-full" onClick={() => setIsMessageSheetOpen(true)}>
                    <MessageSquare className="h-4 w-4 mr-2" />
                    Contact Tasker
                  </Button>
                </div>
              </div>;
        }

        // ====================
        // ISSUE RAISED STATUS - Tasker View
        // ====================
        if (isAcceptedTasker && task.status === "issue_raised") {
          const pendingAmendment = amendments?.find(a => a.status === "pending");
          const taskerEarnings = acceptedBid ? acceptedBid.amount * (1 - platformFeePercent / 100) : 0;
          return <div className="min-h-screen bg-background pb-32 md:pb-8 pt-[57px] md:pt-0">
                <main className="space-y-2 md:max-w-7xl md:mx-auto md:px-6 md:py-8">
                  {/* Status Banner Card */}
                  <section className="px-[5px] md:px-0">
                    <Card className="bg-warning/5 border-warning/20">
                      <div className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div className="w-2 h-2 bg-warning rounded-full animate-pulse"></div>
                            <span className="text-sm font-medium text-warning">Amendment Required</span>
                          </div>
                        </div>
                        <div className="mt-2 text-xs text-foreground">
                          <AlertCircle className="inline h-3 w-3 mr-1 text-warning" />
                          Client has requested changes to your work
                        </div>
                      </div>
                    </Card>
                  </section>

                  {/* Combined Task Info Card */}
                  <section className="px-[5px] md:px-0">
                    <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                      {/* Task Title Section */}
                      <div className="mb-3">
                        <TaskTitleCard title={task.title} budget={task.budget} location={task.location} isRemote={task.isRemote} category={task.category} timeAgo={task.timeAgo} totalBidCount={totalBidCount} isAssigned={isTaskAssigned} />
                      </div>
                      
                      {/* Task Description Section */}
                      <div className="pt-3 border-t border-border mb-3">
                        <TaskDescriptionCard description={task.description} />
                      </div>
                      
                      {/* Task Photos Section */}
                      {task.photos && task.photos.length > 0 && (
                        <div className="pt-3 border-t border-border mb-3">
                          <TaskPhotosCard photos={task.photos} onPhotoClick={url => setSelectedImageUrl(url)} onShowAll={() => setIsPhotoGalleryOpen(true)} />
                        </div>
                      )}
                      
                      {/* Posted By Section */}
                      {task.postedBy && (
                        <div className="pt-3 border-t border-border">
                          <div className="flex items-center space-x-2">
                            <Avatar className="w-8 h-8 flex-shrink-0">
                              <AvatarImage src={task.postedBy.avatar} alt={task.postedBy.name} />
                              <AvatarFallback className="text-xs">
                                {task.postedBy.name.split(' ').map(n => n.charAt(0)).join('').slice(0, 2).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="text-xs font-medium text-foreground">Posted by {task.postedBy.name}</p>
                              <div className="flex items-center text-xs text-muted-foreground">
                                <User className="mr-1 h-3 w-3" />
                                <span>Client</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </section>

                  {/* Task Location Card */}
                  {!task.isRemote && (
                    <section className="px-[5px] md:px-0">
                      <TaskLocationCard location={task.location} mapUrl={task.mapUrl} />
                    </section>
                  )}

                  {/* Your Bid Reminder */}
                  {acceptedBid && <section className="px-[5px]">
                      <Card className="bg-card border-border">
                        <CardHeader className="pb-3">
                          <div className="flex items-center justify-between">
                            <CardTitle className="text-sm font-semibold text-foreground">Your Accepted Bid</CardTitle>
                            <Badge className="bg-success/10 text-success border-success/20">
                              <Check className="h-3 w-3 mr-1" />
                              Accepted
                            </Badge>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                            <span className="text-sm text-muted-foreground">Bid Amount</span>
                            <span className="text-xl font-bold text-foreground">R{acceptedBid.amount}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground">Estimated Duration</span>
                            <span className="text-sm font-semibold text-foreground">
                              {acceptedBid.eta_days} {acceptedBid.eta_days === 1 ? "day" : "days"}
                            </span>
                          </div>
                          {acceptedBid.message && <div className="pt-3 border-t border-border">
                              <p className="text-xs font-medium text-muted-foreground mb-2">Your Message</p>
                              <p className="text-sm text-foreground leading-relaxed">{acceptedBid.message}</p>
                            </div>}
                        </CardContent>
                      </Card>
                    </section>}

                  {/* Your Client */}
                  <section className="px-[5px]">
                    <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                      <h2 className="font-semibold text-foreground mb-3">Your Client</h2>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <Avatar className="h-12 w-12 ring-2 ring-primary/10">
                            <AvatarImage src={task.postedBy.avatar} alt={task.postedBy.name} />
                            <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                              {task.postedBy.name?.split(" ").map(n => n[0]).join("").toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium text-gray-900">{task.postedBy.name}</p>
                            <div className="flex items-center space-x-1 text-xs text-gray-600">
                              <Star className="h-3 w-3 text-warning fill-warning" />
                              <span>4.8 • 12 tasks posted</span>
                            </div>
                          </div>
                        </div>
                        <Button variant="outline" size="sm" onClick={() => setIsMessageSheetOpen(true)}>
                          <MessageSquare className="h-4 w-4 mr-2" />
                          Message
                        </Button>
                      </div>
                    </div>
                  </section>

                  {/* Your Submitted Work */}
                  <section className="px-[5px]">
                    <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                      <div className="flex items-center gap-2 mb-3">
                        <CheckCircle2 className="h-5 w-5 text-success" />
                        <h2 className="font-semibold text-foreground">Your Submitted Work</h2>
                      </div>

                      {(() => {
                    const completionEvidence = Array.isArray((task as any).completion_evidence) ? (task as any).completion_evidence : [];
                    if (completionEvidence.length > 0) {
                      const notes = completionEvidence.find((e: any) => e.type === "notes");
                      const files = completionEvidence.filter((e: any) => e.type === "file");
                      return <div className="p-4 bg-muted rounded-lg space-y-2">
                              {notes?.content && <div>
                                  <p className="text-sm font-medium mb-1">Completion Notes:</p>
                                  <p className="text-sm text-gray-600 whitespace-pre-wrap">{notes.content}</p>
                                </div>}

                              {files.length > 0 && <div>
                                  <p className="text-sm font-medium mb-2">Evidence photos:</p>
                                  {(() => {
                            const imageFiles = files.filter((f: any) => /\.(jpg|jpeg|png|gif|webp)$/i.test(f.url));
                            const photoCount = imageFiles.length;
                            if (photoCount === 0) return null;
                            const handlePhotoClick = () => {
                              setEvidencePhotos(imageFiles.map((f: any) => f.url));
                              setIsEvidenceGalleryOpen(true);
                            };
                            if (photoCount === 1) {
                              return <div className="w-full aspect-[16/9] overflow-hidden bg-muted cursor-pointer" onClick={handlePhotoClick}>
                                          <img src={imageFiles[0].url} alt="Evidence" className="w-full h-full object-cover" />
                                        </div>;
                            }
                            if (photoCount === 2) {
                              return <div className="grid grid-cols-2 gap-1">
                                          {imageFiles.map((file: any, idx: number) => <div key={idx} className="aspect-square overflow-hidden bg-muted cursor-pointer" onClick={handlePhotoClick}>
                                              <img src={file.url} alt={`Evidence ${idx + 1}`} className="w-full h-full object-cover" />
                                            </div>)}
                                        </div>;
                            }
                            if (photoCount === 3) {
                              return <div className="space-y-1">
                                          <div className="grid grid-cols-2 gap-1">
                                            {imageFiles.slice(0, 2).map((file: any, idx: number) => <div key={idx} className="aspect-square overflow-hidden bg-muted cursor-pointer" onClick={handlePhotoClick}>
                                                <img src={file.url} alt={`Evidence ${idx + 1}`} className="w-full h-full object-cover" />
                                              </div>)}
                                          </div>
                                          <div className="w-full aspect-[2/1] overflow-hidden bg-muted cursor-pointer" onClick={handlePhotoClick}>
                                            <img src={imageFiles[2].url} alt="Evidence 3" className="w-full h-full object-cover" />
                                          </div>
                                        </div>;
                            }
                            if (photoCount === 4) {
                              return <div className="grid grid-cols-2 gap-1">
                                          {imageFiles.map((file: any, idx: number) => <div key={idx} className="aspect-square overflow-hidden bg-muted cursor-pointer" onClick={handlePhotoClick}>
                                              <img src={file.url} alt={`Evidence ${idx + 1}`} className="w-full h-full object-cover" />
                                            </div>)}
                                        </div>;
                            }
                            return null;
                          })()}
                                </div>}
                            </div>;
                    }
                    return <p className="text-sm text-gray-500">No evidence provided</p>;
                  })()}
                    </div>
                  </section>

                  {/* Amendment Request from Client */}
                  {pendingAmendment && <section className="px-[5px]">
                      <div className="bg-warning/5 rounded-lg p-4 border border-warning/20">
                        <div className="flex items-center gap-2 mb-3">
                          <AlertCircle className="h-5 w-5 text-warning" />
                          <h2 className="font-semibold text-foreground">Amendment Request</h2>
                        </div>

                        <div className="space-y-2">
                          <div className="p-3 bg-white rounded-lg">
                            <p className="text-xs font-medium text-gray-500 mb-1">Reason Category</p>
                            <p className="text-sm text-gray-900">
                              {pendingAmendment.reason_category.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase())}
                            </p>
                          </div>

                          <div className="p-3 bg-white rounded-lg">
                            <p className="text-xs font-medium text-gray-500 mb-1">Issue Details</p>
                            <p className="text-sm text-gray-900 whitespace-pre-wrap">
                              {pendingAmendment.reason_details}
                            </p>
                          </div>

                          {pendingAmendment.proposed_changes && <div className="p-3 bg-white rounded-lg">
                              <p className="text-xs font-medium text-gray-500 mb-1">Requested Changes</p>
                              <p className="text-sm text-gray-900 whitespace-pre-wrap">
                                {pendingAmendment.proposed_changes}
                              </p>
                            </div>}

                          {pendingAmendment.proposed_refund && acceptedBid && <div className="p-3 bg-white rounded-lg border border-primary/20">
                              <p className="text-xs font-medium text-gray-500 mb-3">Payment Breakdown</p>
                              <div className="space-y-2">
                                <div className="flex justify-between text-sm">
                                  <span className="text-gray-600">Originally Agreed Budget</span>
                                  <span className="font-medium text-gray-900">R{acceptedBid.amount}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                  <span className="text-gray-600">Client Refund</span>
                                  <span className="font-medium text-red-600">-R{pendingAmendment.proposed_refund}</span>
                                </div>
                                <Separator />
                                <div className="flex justify-between text-sm">
                                  <span className="font-medium text-gray-900">New Task Budget</span>
                                  <span className="font-semibold text-gray-900">
                                    R
                                    {(Number(acceptedBid.amount) - Number(pendingAmendment.proposed_refund)).toFixed(2)}
                                  </span>
                                </div>
                                <div className="flex justify-between text-sm">
                                  <span className="text-gray-600">Platform Fee ({platformFeePercent}%)</span>
                                  <span className="font-medium text-red-600">
                                    -R
                                    {((Number(acceptedBid.amount) - Number(pendingAmendment.proposed_refund)) * (platformFeePercent / 100)).toFixed(2)}
                                  </span>
                                </div>
                                <Separator />
                                <div className="flex justify-between">
                                  <span className="text-sm font-semibold text-gray-900">Your Earnings</span>
                                  <span className="text-lg font-bold text-success">
                                    R
                                    {((Number(acceptedBid.amount) - Number(pendingAmendment.proposed_refund)) * (1 - platformFeePercent / 100)).toFixed(2)}
                                  </span>
                                </div>
                              </div>
                              <div className="mt-3 p-2 bg-warning/5 rounded-lg">
                                <p className="text-xs text-gray-600">
                                  <AlertCircle className="inline h-3 w-3 mr-1" />
                                  Funds will be released after resolving the amendment request
                                </p>
                              </div>
                            </div>}
                        </div>
                      </div>
                    </section>}
                </main>

                {/* Bottom Actions */}
                <div className={cn(
                  "fixed bottom-0 left-0 right-0 bg-background border-t p-4 z-50 md:hidden transition-transform duration-300",
                  isBottomBarVisible ? "translate-y-0" : "translate-y-full"
                )}>
                  <div className="flex gap-3">
                    <Button variant="outline" size="icon" className="w-12 h-12 shrink-0" onClick={() => setIsMessageSheetOpen(true)}>
                      <MessageSquare className="h-4 w-4" />
                    </Button>
                    <Button className="flex-1 h-12" onClick={() => {
                  if (pendingAmendment) {
                    setSelectedAmendmentId(pendingAmendment.id);
                    setIsAmendmentSheetOpen(true);
                  }
                }}>
                      Respond to Issue
                    </Button>
                  </div>
                </div>

                {/* Amendment Response Sheet */}
                {pendingAmendment && <AmendmentResponseSheet open={isAmendmentSheetOpen} onOpenChange={setIsAmendmentSheetOpen} response={selectedAmendmentId === pendingAmendment.id ? amendmentResponse : ""} onResponseChange={value => {
              setSelectedAmendmentId(pendingAmendment.id);
              setAmendmentResponse(value);
            }} onAccept={() => handleRespondToAmendment(pendingAmendment.id, true)} onDecline={() => handleRespondToAmendment(pendingAmendment.id, false)} isSubmitting={respondToAmendment.isPending} />}
              </div>;
        }

        // ====================
        // AMENDMENT APPROVED STATUS - Tasker View
        // ====================
        if (isAcceptedTasker && task.status === "amendment_approved") {
          const approvedAmendment = amendments?.find(a => a.status === "amendment_approved");
          const newAmount = approvedAmendment?.proposed_refund ? acceptedBid?.amount - approvedAmendment.proposed_refund : acceptedBid?.amount;
          const refundAmount = approvedAmendment?.proposed_refund || 0;
          const newTaskerEarnings = newAmount ? newAmount * (1 - platformFeePercent / 100) : 0;
          const newPlatformFee = newAmount ? newAmount * (platformFeePercent / 100) : 0;
          return <div className="min-h-screen bg-background pb-32 pt-[57px]">
                <main className="space-y-2">
                  {/* Status Banner Card */}
                  <section className="px-[5px] md:px-0 py-2 md:py-0">
                    <Card className="bg-success/5 border-success/20">
                      <div className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div className="w-2 h-2 bg-success rounded-full"></div>
                            <span className="text-sm font-medium text-success">Amendment Approved</span>
                          </div>
                        </div>
                        <div className="mt-2 text-xs text-foreground">
                          <CheckCircle2 className="inline h-3 w-3 mr-1 text-success" />
                          You've approved the client's amendment request
                        </div>
                      </div>
                    </Card>
                  </section>

                  {/* Task Title Card */}
                  <section className="px-4 md:py-0">
                    <TaskTitleCard title={task.title} budget={`R${newAmount}`} location={task.location} isRemote={task.isRemote} category={task.category} timeAgo={task.timeAgo} totalBidCount={totalBidCount} isAssigned={isTaskAssigned} />
                  </section>

                  {/* Task Description Card */}
                  <section className="px-4 md:py-0">
                    <TaskDescriptionCard description={task.description} />
                  </section>

                  {/* Task Photos Card */}
                  {task.photos && task.photos.length > 0 && <section className="px-4 md:py-0">
                      <TaskPhotosCard photos={task.photos} onPhotoClick={url => setSelectedImageUrl(url)} onShowAll={() => setIsPhotoGalleryOpen(true)} />
                    </section>}

                  {/* Your Bid Reminder */}
                  {acceptedBid && <section className="px-[5px]">
                      <Card className="bg-card border-border">
                        <CardHeader className="pb-3">
                          <div className="flex items-center justify-between">
                            <CardTitle className="text-sm font-semibold text-foreground">Your Original Bid</CardTitle>
                            <Badge className="bg-warning/10 text-warning border-warning/20">
                              <AlertCircle className="h-3 w-3 mr-1" />
                              Amended
                            </Badge>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                            <span className="text-sm text-muted-foreground">Original Bid Amount</span>
                            <span className="text-xl font-bold text-foreground">R{acceptedBid.amount}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground">Estimated Duration</span>
                            <span className="text-sm font-semibold text-foreground">
                              {acceptedBid.eta_days} {acceptedBid.eta_days === 1 ? "day" : "days"}
                            </span>
                          </div>
                          {acceptedBid.message && <div className="pt-3 border-t border-border">
                              <p className="text-xs font-medium text-muted-foreground mb-2">Your Message</p>
                              <p className="text-sm text-foreground leading-relaxed">{acceptedBid.message}</p>
                            </div>}
                        </CardContent>
                      </Card>
                    </section>}

                  {/* Amendment Details */}
                  {approvedAmendment && <section className="px-[5px]">
                      <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                        <div className="flex items-center gap-2 mb-3">
                          <FileText className="h-5 w-5 text-primary" />
                          <h2 className="font-semibold text-foreground">Amendment Details</h2>
                        </div>

                        <div className="space-y-2">
                          <div className="p-3 bg-muted rounded-lg">
                            <p className="text-xs font-medium text-gray-500 mb-1">Client's Reason</p>
                            <p className="text-sm text-gray-900">
                              {approvedAmendment.reason_category.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase())}
                            </p>
                          </div>

                          <div className="p-3 bg-muted rounded-lg">
                            <p className="text-xs font-medium text-gray-500 mb-1">Details</p>
                            <p className="text-sm text-gray-900 whitespace-pre-wrap">
                              {approvedAmendment.reason_details}
                            </p>
                          </div>

                          {approvedAmendment.proposed_changes && <div className="p-3 bg-muted rounded-lg">
                              <p className="text-xs font-medium text-gray-500 mb-1">Changes to Make</p>
                              <p className="text-sm text-gray-900 whitespace-pre-wrap">
                                {approvedAmendment.proposed_changes}
                              </p>
                            </div>}

                          {approvedAmendment.tasker_response && <div className="p-3 bg-success/5 rounded-lg border border-success/20">
                              <p className="text-xs font-medium text-gray-500 mb-1">Your Response</p>
                              <p className="text-sm text-gray-900 whitespace-pre-wrap">
                                {approvedAmendment.tasker_response}
                              </p>
                            </div>}
                        </div>
                      </div>
                    </section>}

                  {/* Updated Earnings */}
                  <section className="px-[5px]">
                    <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                      <h2 className="font-semibold text-foreground mb-3">Updated Earnings</h2>

                      <div className="space-y-3">
                        <div className="p-3 bg-muted rounded-lg">
                          <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-600">Originally Agreed Budget:</span>
                              <span className="text-gray-900">R{acceptedBid?.amount}</span>
                            </div>
                            <div className="flex justify-between text-sm text-warning">
                              <span>Reduction:</span>
                              <span>-R{refundAmount}</span>
                            </div>
                            <div className="flex justify-between text-base font-semibold pt-2 border-t border-gray-200">
                              <span className="text-gray-900">New Task Amount:</span>
                              <span className="text-gray-900">R{newAmount}</span>
                            </div>
                          </div>
                        </div>

                        <div className="p-3 bg-success/5 rounded-lg border border-success/20">
                          <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-600">New task amount:</span>
                              <span className="text-gray-900">R{newAmount}</span>
                            </div>
                            <div className="flex justify-between text-xs text-gray-600">
                              <span>Platform fee ({platformFeePercent}%):</span>
                              <span>-R{newPlatformFee.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-base font-semibold pt-2 border-t border-success/20">
                              <span className="text-success">You'll Earn:</span>
                              <span className="text-success">R{newTaskerEarnings.toFixed(2)}</span>
                            </div>
                          </div>
                        </div>

                        <div className="p-3 bg-primary/10 rounded-lg border border-primary/20">
                          <div className="flex items-start text-xs text-foreground">
                            <AlertCircle className="h-3 w-3 mr-2 text-primary mt-0.5 flex-shrink-0" />
                            <span>Funds will be released after resolving the amendment request</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Task Description */}
                  <section className="px-[5px]">
                    <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                      <h2 className="font-semibold text-foreground mb-3">Task Details</h2>
                      <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                        {task.description}
                      </p>
                    </div>
                  </section>

                  {/* Your Client */}
                  <section className="px-[5px]">
                    <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                      <h2 className="font-semibold text-foreground mb-3">Your Client</h2>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <Avatar className="h-12 w-12 ring-2 ring-primary/10">
                            <AvatarImage src={task.postedBy.avatar} alt={task.postedBy.name} />
                            <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                              {task.postedBy.name?.split(" ").map(n => n[0]).join("").toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium text-gray-900">{task.postedBy.name}</p>
                            <div className="flex items-center space-x-1 text-xs text-gray-600">
                              <Star className="h-3 w-3 text-warning fill-warning" />
                              <span>4.8 • 12 tasks posted</span>
                            </div>
                          </div>
                        </div>
                        <Button variant="outline" size="sm" onClick={() => setIsMessageSheetOpen(true)}>
                          <MessageSquare className="h-4 w-4 mr-2" />
                          Message
                        </Button>
                      </div>
                    </div>
                  </section>
                </main>

                {/* Bottom Actions */}
                <div className={cn(
                  "fixed bottom-0 left-0 right-0 bg-background border-t p-4 z-50 md:hidden transition-transform duration-300",
                  isBottomBarVisible ? "translate-y-0" : "translate-y-full"
                )}>
                  <div className="flex items-center justify-between text-xs text-gray-600 mb-3">
                    <span>Amendment approved • Continue with task</span>
                    <span className="flex items-center text-success">
                      <Shield className="h-3 w-3 mr-1" />
                      Protected
                    </span>
                  </div>

                  <div className="flex space-x-2">
                    <Button variant="outline" size="icon" className="w-12 h-12 bg-gray-100" onClick={() => setIsMessageSheetOpen(true)}>
                      <MessageSquare className="h-5 w-5" />
                    </Button>
                    <Button className="flex-1 h-12 bg-primary text-white" onClick={() => setIsEvidenceModalOpen(true)}>
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Request Completion
                    </Button>
                  </div>
                </div>
              </div>;
        }

        // ====================
        // AWAITING REVIEW STATUS - Client View
        // ====================
        if (isTaskOwner && task.status === "awaiting_review") {
          const reviewDeadline = (task as any).completion_requested_at ? new Date(new Date((task as any).completion_requested_at).getTime() + 24 * 60 * 60 * 1000) : null;
          const completionEvidence = Array.isArray((task as any).completion_evidence) ? (task as any).completion_evidence : [];
          return <>
                <DeclineCompletionModal open={isDeclineModalOpen} onOpenChange={setIsDeclineModalOpen} onAmendment={handleDeclineAmendment} onDispute={handleDeclineDispute} isSubmitting={createAmendment.isPending || createDispute.isPending} taskId={task.id} />

                <CompletionEvidenceModal open={isEvidenceModalOpen} onOpenChange={setIsEvidenceModalOpen} taskId={task.id} onSubmit={handleRequestCompletion} isSubmitting={requestCompletion.isPending} />

                <div className="min-h-screen bg-background pb-32 pt-[57px]">
                  <main className="space-y-2">
                    {/* Status Card */}
                    <section className="px-[5px]">
                      <Card className="bg-warning/5 border-warning/20">
                        <div className="p-4">
                          <div className="flex items-start gap-3">
                            <div className="bg-warning/10 p-2 rounded-lg">
                              <AlertCircle className="h-5 w-5 text-warning" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-semibold text-gray-900 mb-1">Review Completion</p>
                              <p className="text-sm text-gray-600">
                                The tasker has submitted their work.{" "}
                                {reviewDeadline && <>
                                    Review by{" "}
                                    <span className="font-medium">{format(reviewDeadline, "MMM d, h:mm a")}</span>
                                  </>}{" "}
                                or it will be auto-approved.
                              </p>
                            </div>
                          </div>
                        </div>
                      </Card>
                    </section>

                    {/* Combined Task Info Card */}
                    <section className="px-[5px] md:px-0">
                      <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                        {/* Task Title Section */}
                        <div className="mb-3">
                          <TaskTitleCard title={task.title} budget={task.budget} location={task.location} isRemote={task.isRemote} category={task.category} timeAgo={task.timeAgo} totalBidCount={totalBidCount} isAssigned={isTaskAssigned} />
                        </div>
                        
                        {/* Task Description Section */}
                        <div className="pt-3 border-t border-border mb-3">
                          <TaskDescriptionCard description={task.description} />
                        </div>
                        
                        {/* Task Photos Section */}
                      {task.photos && task.photos.length > 0 && (
                        <div className="pt-3 border-t border-border mb-3">
                          <TaskPhotosCard photos={task.photos} onPhotoClick={url => setSelectedImageUrl(url)} onShowAll={() => setIsPhotoGalleryOpen(true)} />
                        </div>
                      )}
                      
                      {/* Posted By Section */}
                        {task.postedBy && (
                          <div className="pt-3 border-t border-border">
                            <div className="flex items-center space-x-2">
                              <Avatar className="w-8 h-8 flex-shrink-0">
                                <AvatarImage src={task.postedBy.avatar} alt={task.postedBy.name} />
                                <AvatarFallback className="text-xs">
                                  {task.postedBy.name.split(' ').map(n => n.charAt(0)).join('').slice(0, 2).toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="text-xs font-medium text-foreground">Posted by {task.postedBy.name}</p>
                                <div className="flex items-center text-xs text-muted-foreground">
                                  <User className="mr-1 h-3 w-3" />
                                  <span>Client</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </section>

                    {/* Task Location Card */}
                    {!task.isRemote && (
                      <section className="px-[5px] md:px-0">
                        <TaskLocationCard location={task.location} mapUrl={task.mapUrl} />
                      </section>
                    )}

                    {/* Assigned Tasker Card */}
                    {acceptedBid && acceptedBid.profiles && <section className="px-[5px] md:px-0">
                        <AssignedTaskerCard tasker={acceptedBid.profiles} bidAmount={acceptedBid.amount} bidMessage={acceptedBid.message} timeEstimate={(acceptedBid as any).time_estimate} onMessageClick={() => setIsMessageSheetOpen(true)} showMessageButton={true} title="Your Accepted Bid" etaDays={acceptedBid.eta_days} />
                      </section>}

                    {/* Work Submitted Section */}
                    <section className="px-[5px]">
                      <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                        <div className="flex items-center gap-2 mb-3">
                          <CheckCircle2 className="h-5 w-5 text-success" />
                          <h2 className="font-semibold text-foreground">Work Submitted for Review</h2>
                        </div>
                        <p className="text-sm text-gray-600 mb-4">
                          Review the completed work and decide whether to accept or request changes
                        </p>

                        {completionEvidence.length > 0 ? <div className="space-y-2">
                            {(() => {
                        const notes = completionEvidence.find((e: any) => e.type === "notes");
                        const files = completionEvidence.filter((e: any) => e.type === "file");
                        return <div className="p-4 bg-muted rounded-lg space-y-2">
                                  {notes?.content && <div>
                                      <p className="text-sm font-medium mb-1">Completion Notes:</p>
                                      <p className="text-sm text-gray-600 whitespace-pre-wrap">{notes.content}</p>
                                    </div>}

                                  {files.length > 0 && <div>
                                      <p className="text-sm font-medium mb-2">Evidence photos:</p>
                                      {(() => {
                              const imageFiles = files.filter((f: any) => /\.(jpg|jpeg|png|gif|webp)$/i.test(f.url));
                              const photoCount = imageFiles.length;
                              if (photoCount === 0) return null;
                              const handlePhotoClick = () => {
                                setEvidencePhotos(imageFiles.map((f: any) => f.url));
                                setIsEvidenceGalleryOpen(true);
                              };
                              if (photoCount === 1) {
                                return <div className="w-full aspect-[16/9] overflow-hidden bg-muted cursor-pointer" onClick={handlePhotoClick}>
                                              <img src={imageFiles[0].url} alt="Evidence" className="w-full h-full object-cover" />
                                            </div>;
                              }
                              if (photoCount === 2) {
                                return <div className="grid grid-cols-2 gap-1">
                                              {imageFiles.map((file: any, idx: number) => <div key={idx} className="aspect-square overflow-hidden bg-muted cursor-pointer" onClick={handlePhotoClick}>
                                                  <img src={file.url} alt={`Evidence ${idx + 1}`} className="w-full h-full object-cover" />
                                                </div>)}
                                            </div>;
                              }
                              if (photoCount === 3) {
                                return <div className="space-y-1">
                                              <div className="grid grid-cols-2 gap-1">
                                                {imageFiles.slice(0, 2).map((file: any, idx: number) => <div key={idx} className="aspect-square overflow-hidden bg-muted cursor-pointer" onClick={handlePhotoClick}>
                                                    <img src={file.url} alt={`Evidence ${idx + 1}`} className="w-full h-full object-cover" />
                                                  </div>)}
                                              </div>
                                              <div className="w-full aspect-[2/1] overflow-hidden bg-muted cursor-pointer" onClick={handlePhotoClick}>
                                                <img src={imageFiles[2].url} alt="Evidence 3" className="w-full h-full object-cover" />
                                              </div>
                                            </div>;
                              }
                              if (photoCount === 4) {
                                return <div className="grid grid-cols-2 gap-1">
                                              {imageFiles.map((file: any, idx: number) => <div key={idx} className="aspect-square overflow-hidden bg-muted cursor-pointer" onClick={handlePhotoClick}>
                                                  <img src={file.url} alt={`Evidence ${idx + 1}`} className="w-full h-full object-cover" />
                                                </div>)}
                                            </div>;
                              }
                              return null;
                            })()}
                                    </div>}
                                </div>;
                      })()}
                          </div> : <p className="text-sm text-gray-500">No evidence provided</p>}
                      </div>
                    </section>
                  </main>
                </div>

                {/* Sticky Bottom Bar */}
                <div className={cn(
                  "fixed bottom-0 left-0 right-0 bg-card border-t border-border shadow-lg z-50 md:hidden transition-transform duration-300",
                  isBottomBarVisible ? "translate-y-0" : "translate-y-full"
                )}>
                  <div className="px-4 py-3">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Button variant="outline" className="flex-1 h-11" onClick={() => setIsDeclineModalOpen(true)} disabled={completeTask.isPending}>
                          Decline
                        </Button>
                        <Button onClick={handleCompleteTask} disabled={completeTask.isPending} className="flex-1 h-11">
                          {completeTask.isPending ? <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              Accepting...
                            </> : <>
                              <CheckCircle2 className="h-4 w-4 mr-2" />
                              Accept Work
                            </>}
                        </Button>
                      </div>
                      <p className="text-[10px] text-muted-foreground text-center flex items-center justify-center gap-1">
                        <Shield className="h-3 w-3 flex-shrink-0 text-success" />
                        <span>Review deadline: {reviewDeadline && format(reviewDeadline, "MMM d, h:mm a")}</span>
                      </p>
                    </div>
                  </div>
                </div>
              </>;
        }

        // ====================
        // AWAITING REVIEW STATUS - Tasker View
        // ====================
        if (isAcceptedTasker && task.status === "awaiting_review") {
          const taskerEarnings = acceptedBid ? acceptedBid.amount * (1 - platformFeePercent / 100) : 0;
          const platformFee = acceptedBid ? acceptedBid.amount * (platformFeePercent / 100) : 0;
          const completionEvidence = (task as any).completion_evidence || [];
          const reviewDeadline = (task as any).review_deadline;
          return <div className="min-h-screen bg-background pb-32 md:pb-8 pt-[57px] md:pt-0">
                <main className="md:max-w-7xl md:mx-auto md:px-6 md:py-8 space-y-2">
                  {/* Status Banner Card */}
                  <section className="px-[5px] md:px-0">
                    <Card className="bg-warning/5 border-warning/20">
                      <div className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div className="w-2 h-2 bg-warning rounded-full animate-pulse"></div>
                            <span className="text-sm font-medium text-warning">Under Review</span>
                          </div>
                          <span className="text-xs text-muted-foreground">
                            {reviewDeadline && formatDistanceToNow(new Date(reviewDeadline), {
                          addSuffix: true
                        })}
                          </span>
                        </div>
                        <div className="mt-2 text-xs text-foreground">
                          <Clock className="inline h-3 w-3 mr-1 text-warning" />
                          Client has 24 hours to review your work
                        </div>
                      </div>
                    </Card>
                  </section>

                  {/* Task Title Card */}
                  <section className="px-[5px]">
                    <TaskTitleCard title={task.title} budget={task.budget} location={task.location} isRemote={task.isRemote} category={task.category} timeAgo={task.timeAgo} totalBidCount={totalBidCount} isAssigned={isTaskAssigned} />
                  </section>

                  {/* Task Description Card */}
                  <section className="px-[5px]">
                    <TaskDescriptionCard description={task.description} />
                  </section>

                  {/* Task Photos Card */}
                  {task.photos && task.photos.length > 0 && <section className="px-[5px]">
                      <TaskPhotosCard photos={task.photos} onPhotoClick={url => setSelectedImageUrl(url)} onShowAll={() => setIsPhotoGalleryOpen(true)} />
                    </section>}

                  {/* Task Location Card */}
                  {!task.isRemote && (
                    <section className="px-[5px] md:px-0">
                      <TaskLocationCard location={task.location} mapUrl={task.mapUrl} />
                    </section>
                  )}

                  {/* Your Bid Reminder */}
                  {acceptedBid && <section className="px-[5px]">
                      <Card className="bg-card border-border">
                        <CardHeader className="pb-3">
                          <div className="flex items-center justify-between">
                            <CardTitle className="text-sm font-semibold text-foreground">Your Accepted Bid</CardTitle>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground">Estimated Duration</span>
                            <span className="text-sm font-semibold text-foreground">
                              {acceptedBid.eta_days} {acceptedBid.eta_days === 1 ? "day" : "days"}
                            </span>
                          </div>
                          {acceptedBid.message && <div className="pt-3 border-t border-border">
                              <p className="text-xs font-medium text-muted-foreground mb-2">Your Message:</p>
                              <p className="text-sm text-foreground leading-relaxed">{acceptedBid.message}</p>
                            </div>}
                        </CardContent>
                      </Card>
                    </section>}

                  {/* Submitted Evidence */}
                  {completionEvidence && completionEvidence.length > 0 && <section className="px-[5px]">
                      <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                        <div className="flex items-center justify-between mb-3">
                          <h2 className="font-semibold text-gray-900">Work Submitted</h2>
                          
                        </div>

                        <div className="space-y-3">
                          {/* Completion Notes */}
                          {completionEvidence.some((e: any) => e.type === "notes" && e.content) && <div className="bg-muted rounded-lg p-3">
                              <p className="text-xs font-medium text-gray-700 mb-1">Completion Notes</p>
                              {completionEvidence.filter((e: any) => e.type === "notes" && e.content).map((evidence: any, idx: number) => <p key={idx} className="text-sm text-gray-900">{evidence.content}</p>)}
                            </div>}

                          {/* Evidence Photos in Grid */}
                          {(() => {
                      const photos = completionEvidence.filter((e: any) => e.type === "file" && e.url).map((e: any) => e.url);
                      if (photos.length === 0) return null;
                      return <div>
                                <p className="text-xs font-medium text-gray-700 mb-2">Attached Evidence</p>
                                {photos.length === 1 && <div className="w-full aspect-video overflow-hidden rounded-lg cursor-pointer hover:opacity-90 transition-opacity" onClick={() => setSelectedImageUrl(photos[0])}>
                                    <img className="w-full h-full object-cover" src={photos[0]} alt="Evidence photo" />
                                  </div>}
                                {photos.length === 2 && <div className="grid grid-cols-2 gap-1">
                                    {photos.map((photo, idx) => <div key={idx} className="aspect-square overflow-hidden rounded-lg cursor-pointer hover:opacity-90 transition-opacity" onClick={() => setSelectedImageUrl(photo)}>
                                        <img className="w-full h-full object-cover" src={photo} alt={`Evidence photo ${idx + 1}`} />
                                      </div>)}
                                  </div>}
                                {photos.length === 3 && <div className="space-y-1">
                                    <div className="grid grid-cols-2 gap-1">
                                      {photos.slice(0, 2).map((photo, idx) => <div key={idx} className="aspect-square overflow-hidden rounded-lg cursor-pointer hover:opacity-90 transition-opacity" onClick={() => setSelectedImageUrl(photo)}>
                                          <img className="w-full h-full object-cover" src={photo} alt={`Evidence photo ${idx + 1}`} />
                                        </div>)}
                                    </div>
                                    <div className="w-full aspect-[2/1] overflow-hidden rounded-lg cursor-pointer hover:opacity-90 transition-opacity" onClick={() => setSelectedImageUrl(photos[2])}>
                                      <img className="w-full h-full object-cover" src={photos[2]} alt="Evidence photo 3" />
                                    </div>
                                  </div>}
                                {photos.length >= 4 && <div className="grid grid-cols-2 gap-1">
                                    {photos.slice(0, 4).map((photo, idx) => <div key={idx} className="aspect-square overflow-hidden rounded-lg cursor-pointer hover:opacity-90 transition-opacity" onClick={() => setSelectedImageUrl(photo)}>
                                        <img className="w-full h-full object-cover" src={photo} alt={`Evidence photo ${idx + 1}`} />
                                      </div>)}
                                  </div>}
                              </div>;
                    })()}
                        </div>
                      </div>
                    </section>}

                  {/* Earnings Summary */}
                  <section className="px-[5px]">
                    <div className="bg-gradient-to-r from-warning/10 to-warning/5 rounded-lg p-4 border border-warning/20">
                      <div className="flex items-center justify-between mb-3">
                        <h2 className="font-semibold text-foreground">Your Earnings</h2>
                        
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-700">Task amount</span>
                          <span className="text-lg font-bold text-gray-900">R{acceptedBid?.amount || 0}</span>
                        </div>
                        <div className="flex items-center justify-between text-xs text-gray-600">
                          <span>Platform fee ({platformFeePercent}%)</span>
                          <span>-R{platformFee.toFixed(2)}</span>
                        </div>
                        <div className="flex items-center justify-between text-sm font-medium text-warning pt-2 border-t border-warning/20">
                          <span>You'll receive</span>
                          <span className="text-lg">R{taskerEarnings.toFixed(2)}</span>
                        </div>
                      </div>

                      <div className="mt-3 p-2 bg-white/50 rounded-lg">
                        <div className="flex items-center text-xs text-gray-600">
                          <AlertCircle className="h-3 w-3 mr-2 text-warning" />
                          <span>
                            Funds will be released after client approval (auto-approved in{" "}
                            {reviewDeadline && formatDistanceToNow(new Date(reviewDeadline))})
                          </span>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Task Title Card - Hidden for completion_requested status */}

                  {/* Task Description Card - Hidden for completion_requested status */}

                  {/* Task Photos Card - Hidden for completion_requested status (already shown above) */}

                  {/* Client Info - Hidden for completion_requested status */}
                </main>

                {/* Bottom Info Bar */}
                <div className={cn(
                  "fixed bottom-0 left-0 right-0 bg-card border-t border-border p-4 z-50 md:hidden transition-transform duration-300",
                  isBottomBarVisible ? "translate-y-0" : "translate-y-full"
                )}>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
                      <span>Completion submitted • Under review</span>
                      <span className="flex items-center text-warning">
                        <Clock className="h-3 w-3 mr-1" />
                        Pending
                      </span>
                    </div>

                    <div className="flex space-x-2">
                      <Button variant="outline" size="icon" className="w-12 h-12 bg-gray-100" onClick={() => setIsMessageSheetOpen(true)}>
                        <MessageSquare className="h-5 w-5" />
                      </Button>
                      <Button className="flex-1 h-12 bg-warning/10 text-warning border border-warning/20 hover:bg-warning/20" disabled>
                        <Timer className="h-4 w-4 mr-2" />
                        Awaiting Client Review
                      </Button>
                    </div>
                  </div>
                </div>
              </div>;
        }

        // ====================
        // FUNDED/DEPOSITED STATUS - Client View (Ready to Start)
        // ====================
        if (isTaskOwner && (task.status === "funded" || task.status === "assigned" && escrowDetails?.status === "escrow_funded")) {
          const platformFee = acceptedBid ? acceptedBid.amount * (platformFeePercent / 100) : 0;
          const totalPaid = acceptedBid ? Number(acceptedBid.amount) + Number(platformFee) : 0;
          return <div className="min-h-screen bg-background pb-32 md:pb-8 pt-[57px] md:pt-0">
                <main className="md:max-w-7xl md:mx-auto md:px-6 md:py-8">
                  {/* Status Banner Card */}
                  <section className="px-[5px] md:px-0 py-2 md:py-0">
                    <Card className="bg-primary/5 border-primary/20">
                      <div className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div className="w-2 h-2 bg-primary rounded-full animate-pulse"></div>
                            <span className="text-sm font-medium text-primary">Ready to Start</span>
                          </div>
                          <span className="text-xs text-muted-foreground">Payment secured 1 hour ago</span>
                        </div>
                        <div className="mt-2 text-xs text-foreground">
                          <Shield className="inline h-3 w-3 mr-1 text-success" />
                          Your payment is safely held in escrow
                        </div>
                      </div>
                    </Card>
                  </section>

                  {/* Task Title Card */}
                  <section className="px-4 md:py-0">
                    <TaskTitleCard title={task.title} budget={task.budget} location={task.location} isRemote={task.isRemote} category={task.category} timeAgo={task.timeAgo} totalBidCount={totalBidCount} isAssigned={isTaskAssigned} />
                  </section>

                  {/* Task Description Card */}
                  <section className="px-4 md:py-0">
                    <TaskDescriptionCard description={task.description} />
                  </section>

                  {/* Assigned Tasker Card */}
                  {acceptedBid && acceptedBid.profiles && <section className="px-4 md:py-0">
                      <AssignedTaskerCard tasker={acceptedBid.profiles} bidAmount={acceptedBid.amount} bidMessage={acceptedBid.message} timeEstimate={(acceptedBid as any).time_estimate} onMessageClick={() => navigate(`/messages?task=${task.id}`)} showMessageButton={true} title="Your Accepted Bid" etaDays={acceptedBid.eta_days} />
                    </section>}

                  {/* Task Photos Card */}
                  {task.photos && task.photos.length > 0 && <section className="px-4 md:py-0">
                      <TaskPhotosCard photos={task.photos} onPhotoClick={url => setSelectedImageUrl(url)} onShowAll={() => setIsPhotoGalleryOpen(true)} />
                    </section>}

                  {/* Task Location Card */}
                  {!task.isRemote && (
                    <section className="px-[5px] md:px-0">
                      <TaskLocationCard location={task.location} mapUrl={task.mapUrl} />
                    </section>
                  )}

                  {/* Payment Details */}
                  <section className="px-[5px]">
                    <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                      <div className="flex items-center space-x-3 mb-3">
                        <div className="w-10 h-10 bg-success/10 rounded-lg flex items-center justify-center">
                          <Shield className="h-5 w-5 text-success" />
                        </div>
                        <div>
                          <h2 className="font-semibold text-gray-900">Payment Secured</h2>
                          <p className="text-xs text-gray-600">TradeSafe escrow protection active</p>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="p-3 bg-success/5 rounded-lg border border-success/20">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium text-gray-900">Task Amount</span>
                            <span className="text-lg font-bold text-gray-900">R{acceptedBid?.amount || 0}</span>
                          </div>
                          <div className="flex items-center justify-between text-sm font-medium text-success pt-2 border-t border-success/20">
                            <span>Total in Escrow</span>
                            <span>R{acceptedBid?.amount || 0}</span>
                          </div>
                        </div>

                        <div className="text-xs text-gray-600 space-y-1">
                          <div className="flex items-center">
                            <CheckCircle className="h-3 w-3 text-success mr-2 flex-shrink-0" />
                            <span>Payment secured in escrow</span>
                          </div>
                          <div className="flex items-center">
                            <Clock className="h-3 w-3 text-primary mr-2 flex-shrink-0" />
                            <span>Released when work is completed and approved</span>
                          </div>
                          <div className="flex items-center">
                            <ArrowLeft className="h-3 w-3 text-primary mr-2 flex-shrink-0" />
                            <span>Full refund protection if unsatisfactory</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </section>
                </main>

                {/* Bottom Actions */}
                <div className={cn(
                  "fixed bottom-0 left-0 right-0 bg-card border-t border-border p-4 z-50 md:hidden transition-transform duration-300",
                  isBottomBarVisible ? "translate-y-0" : "translate-y-full"
                )}>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
                      <span>Payment secured in TradeSafe escrow</span>
                      <span className="flex items-center text-success">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Protected
                      </span>
                    </div>

                    <div className="flex space-x-2">
                      <Dialog open={isCancelDialogOpen} onOpenChange={setIsCancelDialogOpen}>
                        <DialogTrigger asChild>
                          <Button variant="outline" className="flex-1 h-12 bg-gray-100 text-gray-700 hover:bg-gray-200">
                            <X className="h-4 w-4 mr-2" />
                            Cancel Task
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Cancel Task</DialogTitle>
                            <DialogDescription>
                              Are you sure you want to cancel this task? This action cannot be undone and may result in
                              cancellation fees.
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-2">
                            <Textarea placeholder="Please provide a reason for cancellation..." value={cancelReason} onChange={e => setCancelReason(e.target.value)} className="min-h-[100px]" />
                            <div className="flex space-x-2">
                              <Button variant="outline" onClick={() => setIsCancelDialogOpen(false)} className="flex-1">
                                Keep Task
                              </Button>
                              <Button onClick={handleCancelTask} className="flex-1 bg-destructive text-white hover:bg-destructive/90" disabled={cancelTask.isPending}>
                                {cancelTask.isPending ? <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Cancelling...
                                  </> : "Confirm Cancellation"}
                              </Button>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                      <Button className="flex-1 h-12 bg-primary text-white" onClick={() => navigate(`/messages?task=${task.id}`)}>
                        <MessageSquare className="h-4 w-4 mr-2" />
                        Message {acceptedBid?.profiles?.first_name || "Tasker"}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>;
        }

        // ====================
        // COMPLETED STATUS - Client View
        // ====================
        if (isTaskOwner && task.status === "completed") {
          const completionEvidence = (task as any).completion_evidence || [];
          return <div className="min-h-screen bg-background pb-12 md:pb-8 pt-[57px] md:pt-0">
                <main className="flex flex-col gap-2 px-[5px] md:max-w-7xl md:mx-auto md:px-6 md:py-8">
                  {/* Success Banner */}
                  <section className="px-[5px]">
                    <Card className="bg-gradient-to-r from-success/10 to-success/5 border-success/20">
                      <div className="px-4 py-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-success rounded-full flex items-center justify-center">
                            <CheckCircle2 className="h-5 w-5 text-white" />
                          </div>
                          <div className="flex-1">
                            <h3 className="font-semibold text-success">Task Completed!</h3>
                            <p className="text-xs text-success/80">
                              Payment released • {format(new Date((task as any).updated_at), "MMM d, yyyy")}
                            </p>
                          </div>
                        </div>
                      </div>
                    </Card>
                  </section>

                  {/* Task Title Card */}
                  <section className="px-[5px]">
                    <TaskTitleCard title={task.title} budget={task.budget} location={task.location} isRemote={task.isRemote} category={task.category} timeAgo={task.timeAgo} totalBidCount={totalBidCount} isAssigned={isTaskAssigned} />
                  </section>

                  {/* Task Description Card */}
                  <section className="px-[5px]">
                    <TaskDescriptionCard description={task.description} />
                  </section>

                  {/* Assigned Tasker Card */}
                  {acceptedBid && acceptedBid.profiles && <section className="px-[5px]">
                      <AssignedTaskerCard tasker={acceptedBid.profiles} bidAmount={acceptedBid.amount} bidMessage={acceptedBid.message} timeEstimate={(acceptedBid as any).time_estimate} onMessageClick={() => navigate(`/messages?task=${task.id}`)} showMessageButton={true} title="Your Accepted Bid" etaDays={acceptedBid.eta_days} />
                    </section>}

                  {/* Task Photos Card */}
                  {task.photos && task.photos.length > 0 && <section className="px-[5px]">
                      <TaskPhotosCard photos={task.photos} onPhotoClick={url => setSelectedImageUrl(url)} onShowAll={() => setIsPhotoGalleryOpen(true)} />
                    </section>}

                  <div className="space-y-3">
                    {/* Completion Evidence */}
                    {completionEvidence && Array.isArray(completionEvidence) && completionEvidence.length > 0 && <section className="px-[5px]">
                        <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                          <div className="flex items-center gap-2 mb-3">
                            <CheckCircle2 className="h-5 w-5 text-success" />
                            <h2 className="font-semibold text-foreground">Completion Evidence</h2>
                          </div>
                          <p className="text-sm text-gray-600 mb-4">
                            The work that was submitted upon completion of this task
                          </p>

                          {completionEvidence.length > 0 ? <div className="space-y-2">
                              {(() => {
                        const notes = completionEvidence.find((e: any) => e.type === "notes");
                        const files = completionEvidence.filter((e: any) => e.type === "file");
                        return <div className="p-4 bg-muted rounded-lg space-y-2">
                                    {notes?.content && <div>
                                        <p className="text-sm font-medium mb-1">Completion Notes:</p>
                                        <p className="text-sm text-gray-600 whitespace-pre-wrap">{notes.content}</p>
                                      </div>}

                                    {files.length > 0 && <div>
                                        <p className="text-sm font-medium mb-2">Evidence photos:</p>
                                        {(() => {
                              const imageFiles = files.filter((f: any) => /\.(jpg|jpeg|png|gif|webp)$/i.test(f.url));
                              const photoCount = imageFiles.length;
                              if (photoCount === 0) return null;
                              const handlePhotoClick = () => {
                                setEvidencePhotos(imageFiles.map((f: any) => f.url));
                                setIsEvidenceGalleryOpen(true);
                              };
                              if (photoCount === 1) {
                                return <div className="w-full aspect-[16/9] overflow-hidden bg-muted cursor-pointer" onClick={handlePhotoClick}>
                                                <img src={imageFiles[0].url} alt="Evidence" className="w-full h-full object-cover" />
                                              </div>;
                              }
                              if (photoCount === 2) {
                                return <div className="grid grid-cols-2 gap-1">
                                                {imageFiles.map((file: any, idx: number) => <div key={idx} className="aspect-square overflow-hidden bg-muted cursor-pointer" onClick={handlePhotoClick}>
                                                    <img src={file.url} alt={`Evidence ${idx + 1}`} className="w-full h-full object-cover" />
                                                  </div>)}
                                              </div>;
                              }
                              if (photoCount === 3) {
                                return <div className="space-y-1">
                                                <div className="grid grid-cols-2 gap-1">
                                                  {imageFiles.slice(0, 2).map((file: any, idx: number) => <div key={idx} className="aspect-square overflow-hidden bg-muted cursor-pointer" onClick={handlePhotoClick}>
                                                      <img src={file.url} alt={`Evidence ${idx + 1}`} className="w-full h-full object-cover" />
                                                    </div>)}
                                                </div>
                                                <div className="w-full aspect-[2/1] overflow-hidden bg-muted cursor-pointer" onClick={handlePhotoClick}>
                                                  <img src={imageFiles[2].url} alt="Evidence 3" className="w-full h-full object-cover" />
                                                </div>
                                              </div>;
                              }
                              if (photoCount === 4) {
                                return <div className="grid grid-cols-2 gap-1">
                                                {imageFiles.map((file: any, idx: number) => <div key={idx} className="aspect-square overflow-hidden bg-muted cursor-pointer" onClick={handlePhotoClick}>
                                                    <img src={file.url} alt={`Evidence ${idx + 1}`} className="w-full h-full object-cover" />
                                                  </div>)}
                                              </div>;
                              }
                              return null;
                            })()}
                                      </div>}
                                  </div>;
                      })()}
                            </div> : <p className="text-sm text-gray-500">No evidence provided</p>}
                        </div>
                      </section>}

                    {/* Payment Released Card */}
                    <section className="px-[5px]">
                      <Card>
                        <CardContent className="p-4">
                          <h2 className="font-semibold text-gray-900 mb-3 flex items-center">
                            <DollarSign className="h-4 w-4 mr-2 text-primary" />
                            Payment Summary
                          </h2>

                          <div className="space-y-3">
                            <div className="flex justify-between items-center">
                              <span className="text-sm text-gray-600">Task Amount</span>
                              <span className="text-sm font-medium">R{acceptedBid?.amount || 0}</span>
                            </div>

                            <Separator />

                            <div className="flex justify-between items-center">
                              <span className="font-semibold text-gray-900">Released to Tasker</span>
                              <span className="text-lg font-bold text-success">R{acceptedBid?.amount || 0}</span>
                            </div>

                            <div className="bg-success/10 rounded-lg p-3 mt-3">
                              <div className="flex items-center space-x-2 text-success text-sm">
                                <CheckCircle2 className="h-4 w-4" />
                                <span>Payment successfully released</span>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </section>
                  </div>
                </main>
              </div>;
        }

        // ====================
        // COMPLETED STATUS - Tasker View
        // ====================
        if (isAssignedTasker && task.status === "completed") {
          const taskerEarnings = acceptedBid ? acceptedBid.amount * (1 - platformFeePercent / 100) : 0;
          const platformFee = acceptedBid ? acceptedBid.amount * (platformFeePercent / 100) : 0;
          const completionEvidence = (task as any).completion_evidence || [];
          return <div className="min-h-screen bg-background pb-20 md:pb-8 pt-[57px] md:pt-0">
                <main className="space-y-2 md:max-w-7xl md:mx-auto md:px-6 md:py-8">
                  {/* Success Banner */}
                  <section className="px-[5px]">
                    <Card className="bg-gradient-to-r from-success/10 to-success/5 border-success/20">
                      <div className="p-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-success rounded-full flex items-center justify-center">
                            <CheckCircle2 className="h-5 w-5 text-white" />
                          </div>
                          <div className="flex-1">
                            <h3 className="font-semibold text-success">Task Completed!</h3>
                            <p className="text-xs text-success/80">
                              You earned R{taskerEarnings.toFixed(2)} •{" "}
                              {format(new Date((task as any).updated_at), "MMM d, yyyy")}
                            </p>
                          </div>
                        </div>
                      </div>
                    </Card>
                  </section>

                  {/* Combined Task Info Card */}
                  <section className="px-[5px] md:px-0">
                    <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                      {/* Task Title Section */}
                      <div className="mb-3">
                        <TaskTitleCard title={task.title} budget={task.budget} location={task.location} isRemote={task.isRemote} category={task.category} timeAgo={task.timeAgo} totalBidCount={totalBidCount} isAssigned={isTaskAssigned} />
                      </div>
                      
                      {/* Task Description Section */}
                      <div className="pt-3 border-t border-border mb-3">
                        <TaskDescriptionCard description={task.description} />
                      </div>
                      
                      {/* Task Photos Section */}
                      {task.photos && task.photos.length > 0 && (
                        <div className="pt-3 border-t border-border mb-3">
                          <TaskPhotosCard photos={task.photos} onPhotoClick={url => setSelectedImageUrl(url)} onShowAll={() => setIsPhotoGalleryOpen(true)} />
                        </div>
                      )}
                      
                      {/* Posted By Section */}
                      {task.postedBy && (
                        <div className="pt-3 border-t border-border">
                          <div className="flex items-center space-x-2">
                            <Avatar className="w-8 h-8 flex-shrink-0">
                              <AvatarImage src={task.postedBy.avatar} alt={task.postedBy.name} />
                              <AvatarFallback className="text-xs">
                                {task.postedBy.name.split(' ').map(n => n.charAt(0)).join('').slice(0, 2).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="text-xs font-medium text-foreground">Posted by {task.postedBy.name}</p>
                              <div className="flex items-center text-xs text-muted-foreground">
                                <User className="mr-1 h-3 w-3" />
                                <span>Client</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </section>

                  {/* Task Location Card */}
                  {!task.isRemote && (
                    <section className="px-[5px] md:px-0">
                      <TaskLocationCard location={task.location} mapUrl={task.mapUrl} />
                    </section>
                  )}

                  <div className="space-y-2">
                    {/* Earnings Summary */}
                    <section className="px-[5px]">
                      <Card>
                        <CardContent className="p-4">
                          <h2 className="font-semibold text-gray-900 mb-3 flex items-center">
                            <DollarSign className="h-4 w-4 mr-2 text-primary" />
                            Your Earnings
                          </h2>

                          <div className="space-y-2">
                            <div className="flex justify-between items-center">
                              <span className="text-sm text-gray-600">Task Amount</span>
                              <span className="text-sm font-medium">R{acceptedBid?.amount || 0}</span>
                            </div>

                            <Separator />

                            <div className="flex justify-between items-center">
                              <span className="font-semibold text-gray-900">Released to Your Wallet</span>
                              <span className="text-lg font-bold text-success">R{taskerEarnings.toFixed(2)}</span>
                            </div>

                            <div className="bg-success/10 rounded-lg p-3 mt-3">
                              <div className="flex items-center space-x-2 text-success text-sm">
                                <CheckCircle2 className="h-4 w-4" />
                                <span>Payment released to your wallet</span>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </section>

                    {/* Completion Evidence */}
                    {completionEvidence && Array.isArray(completionEvidence) && completionEvidence.length > 0 && <section className="px-[5px]">
                        <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                          <div className="flex items-center gap-2 mb-3">
                            <CheckCircle2 className="h-5 w-5 text-success" />
                            <h2 className="font-semibold text-foreground">Completion Evidence</h2>
                          </div>
                          <p className="text-sm text-gray-600 mb-4">The work you submitted upon completion</p>

                          {completionEvidence.length > 0 ? <div className="space-y-2">
                              {(() => {
                        const notes = completionEvidence.find((e: any) => e.type === "notes");
                        const files = completionEvidence.filter((e: any) => e.type === "file");
                        return <div className="p-4 bg-muted rounded-lg space-y-2">
                                    {notes?.content && <div>
                                        <p className="text-sm font-medium mb-1">Completion Notes:</p>
                                        <p className="text-sm text-gray-600 whitespace-pre-wrap">{notes.content}</p>
                                      </div>}

                                    {files.length > 0 && <div>
                                        <p className="text-sm font-medium mb-2">Evidence photos:</p>
                                        {(() => {
                              const imageFiles = files.filter((f: any) => /\.(jpg|jpeg|png|gif|webp)$/i.test(f.url));
                              const photoCount = imageFiles.length;
                              if (photoCount === 0) return null;
                              const handlePhotoClick = () => {
                                setEvidencePhotos(imageFiles.map((f: any) => f.url));
                                setIsEvidenceGalleryOpen(true);
                              };
                              if (photoCount === 1) {
                                return <div className="w-full aspect-[16/9] overflow-hidden bg-muted cursor-pointer" onClick={handlePhotoClick}>
                                                <img src={imageFiles[0].url} alt="Evidence" className="w-full h-full object-cover" />
                                              </div>;
                              }
                              if (photoCount === 2) {
                                return <div className="grid grid-cols-2 gap-1">
                                                {imageFiles.map((file: any, idx: number) => <div key={idx} className="aspect-square overflow-hidden bg-muted cursor-pointer" onClick={handlePhotoClick}>
                                                    <img src={file.url} alt={`Evidence ${idx + 1}`} className="w-full h-full object-cover" />
                                                  </div>)}
                                              </div>;
                              }
                              if (photoCount === 3) {
                                return <div className="space-y-1">
                                                <div className="grid grid-cols-2 gap-1">
                                                  {imageFiles.slice(0, 2).map((file: any, idx: number) => <div key={idx} className="aspect-square overflow-hidden bg-muted cursor-pointer" onClick={handlePhotoClick}>
                                                      <img src={file.url} alt={`Evidence ${idx + 1}`} className="w-full h-full object-cover" />
                                                    </div>)}
                                                </div>
                                                <div className="w-full aspect-[2/1] overflow-hidden bg-muted cursor-pointer" onClick={handlePhotoClick}>
                                                  <img src={imageFiles[2].url} alt="Evidence 3" className="w-full h-full object-cover" />
                                                </div>
                                              </div>;
                              }
                              if (photoCount === 4) {
                                return <div className="grid grid-cols-2 gap-1">
                                                {imageFiles.map((file: any, idx: number) => <div key={idx} className="aspect-square overflow-hidden bg-muted cursor-pointer" onClick={handlePhotoClick}>
                                                    <img src={file.url} alt={`Evidence ${idx + 1}`} className="w-full h-full object-cover" />
                                                  </div>)}
                                              </div>;
                              }
                              return null;
                            })()}
                                      </div>}
                                  </div>;
                      })()}
                            </div> : <p className="text-sm text-gray-500">No evidence provided</p>}
                        </div>
                      </section>}

                    {/* Reference Photos */}
                    {task.photos && task.photos.length > 0 && <section className="px-[5px]">
                        <Card>
                          <CardContent className="p-4">
                            <h2 className="font-semibold text-gray-900 mb-3">Reference Photos</h2>
                            <div className="grid grid-cols-2 gap-2">
                              {task.photos.slice(0, 4).map((photo, idx) => <div key={idx} className="aspect-square rounded-lg overflow-hidden cursor-pointer" onClick={() => setSelectedImageUrl(photo)}>
                                  <img src={photo} alt={`Reference ${idx + 1}`} className="w-full h-full object-cover" />
                                </div>)}
                            </div>
                          </CardContent>
                        </Card>
                      </section>}

                    {/* Your Client section removed - not needed in completed status */}
                  </div>
                </main>
              </div>;
        }

        // ====================
        // CANCELLED_PENDING_REFUND STATUS - Client View
        // ====================
        if (isTaskOwner && task.status === "cancelled_pending_refund") {
          return <div className="min-h-screen bg-background pb-12 md:pb-8 pt-[57px] md:pt-0">
                <main className="flex flex-col gap-2 px-[5px] md:max-w-7xl md:mx-auto md:px-6 md:py-8">
                  {/* Status Banner */}
                  <section className="px-[5px]">
                    <Card className="bg-warning/5 border-warning/20">
                      <div className="px-4 py-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-warning/10 rounded-full flex items-center justify-center">
                            <Clock className="h-5 w-5 text-warning" />
                          </div>
                          <div className="flex-1">
                            <h3 className="font-semibold text-warning">Task Cancelled - Refund Pending</h3>
                            <p className="text-xs text-warning/80">
                              Your refund is being processed
                            </p>
                          </div>
                        </div>
                      </div>
                    </Card>
                  </section>

                  {/* Combined Task Info Card */}
                  <section className="px-[5px] md:px-0">
                    <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                      {/* Task Title Section */}
                      <div className="mb-3">
                        <TaskTitleCard title={task.title} budget={task.budget} location={task.location} isRemote={task.isRemote} category={task.category} timeAgo={task.timeAgo} totalBidCount={totalBidCount} isAssigned={isTaskAssigned} />
                      </div>
                      
                      {/* Task Description Section */}
                      <div className="pt-3 border-t border-border mb-3">
                        <TaskDescriptionCard description={task.description} />
                      </div>
                      
                      {/* Task Photos Section */}
                      {task.photos && task.photos.length > 0 && (
                        <div className="pt-3 border-t border-border mb-3">
                          <TaskPhotosCard photos={task.photos} onPhotoClick={url => setSelectedImageUrl(url)} onShowAll={() => setIsPhotoGalleryOpen(true)} />
                        </div>
                      )}
                      
                      {/* Posted By Section */}
                      {task.postedBy && (
                        <div className="pt-3 border-t border-border">
                          <div className="flex items-center space-x-2">
                            <Avatar className="w-8 h-8 flex-shrink-0">
                              <AvatarImage src={task.postedBy.avatar} alt={task.postedBy.name} />
                              <AvatarFallback className="text-xs">
                                {task.postedBy.name.split(' ').map(n => n.charAt(0)).join('').slice(0, 2).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="text-xs font-medium text-foreground">Posted by {task.postedBy.name}</p>
                              <div className="flex items-center text-xs text-muted-foreground">
                                <User className="mr-1 h-3 w-3" />
                                <span>Client</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </section>

                  {/* Task Location Card */}
                  {!task.isRemote && (
                    <section className="px-[5px] md:px-0">
                      <TaskLocationCard location={task.location} mapUrl={task.mapUrl} />
                    </section>
                  )}

                  {/* Refund Status */}
                  <section className="px-[5px]">
                    <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                      <div className="flex items-center space-x-3 mb-3">
                        <div className="w-10 h-10 bg-warning/10 rounded-lg flex items-center justify-center">
                          <ArrowLeft className="h-5 w-5 text-warning" />
                        </div>
                        <div>
                          <h2 className="font-semibold text-foreground">Refund Processing</h2>
                          <p className="text-xs text-muted-foreground">Your payment is being returned</p>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div className="p-3 bg-warning/5 rounded-lg border border-warning/20">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium text-foreground">Refund Amount</span>
                            <span className="text-lg font-bold text-foreground">
                              {acceptedBid ? `R${acceptedBid.amount}` : task.budget}
                            </span>
                          </div>
                          <div className="flex items-center text-xs text-warning">
                            <Clock className="h-3 w-3 mr-2" />
                            <span>Processing refund to your original payment method</span>
                          </div>
                        </div>

                        <div className="text-xs text-muted-foreground space-y-1">
                          <p>• Refunds typically take 5-10 business days</p>
                          <p>• You'll receive an email confirmation once processed</p>
                          <p>• Contact support if you have questions</p>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Assigned Tasker (if applicable) */}
                  {acceptedBid && acceptedBid.profiles && (
                    <section className="px-[5px]">
                      <AssignedTaskerCard 
                        tasker={acceptedBid.profiles} 
                        bidAmount={acceptedBid.amount} 
                        bidMessage={acceptedBid.message} 
                        timeEstimate={(acceptedBid as any).time_estimate} 
                        onMessageClick={() => navigate(`/messages?task=${task.id}`)} 
                        showMessageButton={false}
                        title="Assigned Tasker" 
                        etaDays={acceptedBid.eta_days} 
                      />
                    </section>
                  )}
                </main>
              </div>;
        }

        // ====================
        // CANCELLED_PENDING_REFUND STATUS - Tasker View
        // ====================
        if (isAcceptedTasker && task.status === "cancelled_pending_refund") {
          return <div className="min-h-screen bg-background pb-12 md:pb-8 pt-[57px] md:pt-0">
                <main className="flex flex-col gap-2 px-[5px] md:max-w-7xl md:mx-auto md:px-6 md:py-8">
                  {/* Status Banner */}
                  <section className="px-[5px]">
                    <Card className="bg-muted/50 border-muted">
                      <div className="px-4 py-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-muted rounded-full flex items-center justify-center">
                            <X className="h-5 w-5 text-muted-foreground" />
                          </div>
                          <div className="flex-1">
                            <h3 className="font-semibold text-muted-foreground">Task Cancelled</h3>
                            <p className="text-xs text-muted-foreground/80">
                              The client cancelled this task
                            </p>
                          </div>
                        </div>
                      </div>
                    </Card>
                  </section>

                  {/* Combined Task Info Card */}
                  <section className="px-[5px] md:px-0">
                    <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                      {/* Task Title Section */}
                      <div className="mb-3">
                        <TaskTitleCard title={task.title} budget={task.budget} location={task.location} isRemote={task.isRemote} category={task.category} timeAgo={task.timeAgo} totalBidCount={totalBidCount} isAssigned={isTaskAssigned} />
                      </div>
                      
                      {/* Task Description Section */}
                      <div className="pt-3 border-t border-border mb-3">
                        <TaskDescriptionCard description={task.description} />
                      </div>
                      
                      {/* Task Photos Section */}
                      {task.photos && task.photos.length > 0 && (
                        <div className="pt-3 border-t border-border mb-3">
                          <TaskPhotosCard photos={task.photos} onPhotoClick={url => setSelectedImageUrl(url)} onShowAll={() => setIsPhotoGalleryOpen(true)} />
                        </div>
                      )}
                      
                      {/* Posted By Section */}
                      {task.postedBy && (
                        <div className="pt-3 border-t border-border">
                          <div className="flex items-center space-x-2">
                            <Avatar className="w-8 h-8 flex-shrink-0">
                              <AvatarImage src={task.postedBy.avatar} alt={task.postedBy.name} />
                              <AvatarFallback className="text-xs">
                                {task.postedBy.name.split(' ').map(n => n.charAt(0)).join('').slice(0, 2).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="text-xs font-medium text-foreground">Posted by {task.postedBy.name}</p>
                              <div className="flex items-center text-xs text-muted-foreground">
                                <User className="mr-1 h-3 w-3" />
                                <span>Client</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </section>

                  {/* Task Location Card */}
                  {!task.isRemote && (
                    <section className="px-[5px] md:px-0">
                      <TaskLocationCard location={task.location} mapUrl={task.mapUrl} />
                    </section>
                  )}

                  {/* Cancellation Info */}
                  <section className="px-[5px]">
                    <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                      <div className="flex items-center space-x-3 mb-3">
                        <div className="w-10 h-10 bg-muted rounded-lg flex items-center justify-center">
                          <AlertCircle className="h-5 w-5 text-muted-foreground" />
                        </div>
                        <div>
                          <h2 className="font-semibold text-foreground">Task Cancelled</h2>
                          <p className="text-xs text-muted-foreground">This task was cancelled by the client</p>
                        </div>
                      </div>

                      <div className="p-3 bg-muted rounded-lg">
                        <p className="text-sm text-muted-foreground">
                          The client has cancelled this task. No payment will be processed. You can browse other available tasks.
                        </p>
                      </div>
                    </div>
                  </section>

                  {/* Your Bid */}
                  {acceptedBid && (
                    <section className="px-[5px]">
                      <Card className="bg-card border-border">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-sm font-semibold text-foreground">Your Accepted Bid</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                            <span className="text-sm text-muted-foreground">Bid Amount</span>
                            <span className="text-xl font-bold text-foreground">R{acceptedBid.amount}</span>
                          </div>
                          {acceptedBid.message && (
                            <div className="pt-3 border-t border-border">
                              <p className="text-xs font-medium text-muted-foreground mb-2">Your Message</p>
                              <p className="text-sm text-foreground leading-relaxed">{acceptedBid.message}</p>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </section>
                  )}
                </main>
              </div>;
        }

        // ====================
        // CANCELLED STATUS - Client View
        // ====================
        if (isTaskOwner && task.status === "cancelled") {
          return <div className="min-h-screen bg-background pb-12 md:pb-8 pt-[57px] md:pt-0">
                <main className="flex flex-col gap-2 px-[5px] md:max-w-7xl md:mx-auto md:px-6 md:py-8">
                  {/* Status Banner */}
                  <section className="px-[5px]">
                    <Card className="bg-muted/50 border-muted">
                      <div className="px-4 py-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-muted rounded-full flex items-center justify-center">
                            <X className="h-5 w-5 text-muted-foreground" />
                          </div>
                          <div className="flex-1">
                            <h3 className="font-semibold text-muted-foreground">Task Cancelled</h3>
                            <p className="text-xs text-muted-foreground/80">
                              This task has been cancelled
                            </p>
                          </div>
                        </div>
                      </div>
                    </Card>
                  </section>

                  {/* Combined Task Info Card */}
                  <section className="px-[5px] md:px-0">
                    <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                      {/* Task Title Section */}
                      <div className="mb-3">
                        <TaskTitleCard title={task.title} budget={task.budget} location={task.location} isRemote={task.isRemote} category={task.category} timeAgo={task.timeAgo} totalBidCount={totalBidCount} isAssigned={isTaskAssigned} />
                      </div>
                      
                      {/* Task Description Section */}
                      <div className="pt-3 border-t border-border mb-3">
                        <TaskDescriptionCard description={task.description} />
                      </div>
                      
                      {/* Task Photos Section */}
                      {task.photos && task.photos.length > 0 && (
                        <div className="pt-3 border-t border-border mb-3">
                          <TaskPhotosCard photos={task.photos} onPhotoClick={url => setSelectedImageUrl(url)} onShowAll={() => setIsPhotoGalleryOpen(true)} />
                        </div>
                      )}
                      
                      {/* Posted By Section */}
                      {task.postedBy && (
                        <div className="pt-3 border-t border-border">
                          <div className="flex items-center space-x-2">
                            <Avatar className="w-8 h-8 flex-shrink-0">
                              <AvatarImage src={task.postedBy.avatar} alt={task.postedBy.name} />
                              <AvatarFallback className="text-xs">
                                {task.postedBy.name.split(' ').map(n => n.charAt(0)).join('').slice(0, 2).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="text-xs font-medium text-foreground">Posted by {task.postedBy.name}</p>
                              <div className="flex items-center text-xs text-muted-foreground">
                                <User className="mr-1 h-3 w-3" />
                                <span>Client</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </section>

                  {/* Task Location Card */}
                  {!task.isRemote && (
                    <section className="px-[5px] md:px-0">
                      <TaskLocationCard location={task.location} mapUrl={task.mapUrl} />
                    </section>
                  )}

                  {/* Cancellation Details */}
                  <section className="px-[5px]">
                    <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                      <div className="flex items-center space-x-3 mb-3">
                        <div className="w-10 h-10 bg-muted rounded-lg flex items-center justify-center">
                          <X className="h-5 w-5 text-muted-foreground" />
                        </div>
                        <div>
                          <h2 className="font-semibold text-foreground">Cancellation Complete</h2>
                          <p className="text-xs text-muted-foreground">This task has been cancelled</p>
                        </div>
                      </div>

                      <div className="space-y-3">
                        {escrowDetails && (
                          <div className="p-3 bg-success/5 rounded-lg border border-success/20">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-sm font-medium text-foreground">Refund Completed</span>
                              <span className="text-lg font-bold text-success">
                                {acceptedBid ? `R${acceptedBid.amount}` : task.budget}
                              </span>
                            </div>
                            <div className="flex items-center text-xs text-success">
                              <CheckCircle2 className="h-3 w-3 mr-2" />
                              <span>Funds returned to your account</span>
                            </div>
                          </div>
                        )}

                        <div className="p-3 bg-muted rounded-lg">
                          <p className="text-sm text-muted-foreground">
                            This task has been cancelled. {escrowDetails ? 'Your payment has been refunded.' : 'No payment was processed.'}
                          </p>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Assigned Tasker (if applicable) */}
                  {acceptedBid && acceptedBid.profiles && (
                    <section className="px-[5px]">
                      <AssignedTaskerCard 
                        tasker={acceptedBid.profiles} 
                        bidAmount={acceptedBid.amount} 
                        bidMessage={acceptedBid.message} 
                        timeEstimate={(acceptedBid as any).time_estimate} 
                        onMessageClick={() => navigate(`/messages?task=${task.id}`)} 
                        showMessageButton={false}
                        title="Assigned Tasker" 
                        etaDays={acceptedBid.eta_days} 
                      />
                    </section>
                  )}
                </main>
              </div>;
        }

        // ====================
        // CANCELLED STATUS - Tasker View
        // ====================
        if (isAcceptedTasker && task.status === "cancelled") {
          return <div className="min-h-screen bg-background pb-12 md:pb-8 pt-[57px] md:pt-0">
                <main className="flex flex-col gap-2 px-[5px] md:max-w-7xl md:mx-auto md:px-6 md:py-8">
                  {/* Status Banner */}
                  <section className="px-[5px]">
                    <Card className="bg-muted/50 border-muted">
                      <div className="px-4 py-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-muted rounded-full flex items-center justify-center">
                            <X className="h-5 w-5 text-muted-foreground" />
                          </div>
                          <div className="flex-1">
                            <h3 className="font-semibold text-muted-foreground">Task Cancelled</h3>
                            <p className="text-xs text-muted-foreground/80">
                              This task has been cancelled
                            </p>
                          </div>
                        </div>
                      </div>
                    </Card>
                  </section>

                  {/* Combined Task Info Card */}
                  <section className="px-[5px] md:px-0">
                    <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                      {/* Task Title Section */}
                      <div className="mb-3">
                        <TaskTitleCard title={task.title} budget={task.budget} location={task.location} isRemote={task.isRemote} category={task.category} timeAgo={task.timeAgo} totalBidCount={totalBidCount} isAssigned={isTaskAssigned} />
                      </div>
                      
                      {/* Task Description Section */}
                      <div className="pt-3 border-t border-border mb-3">
                        <TaskDescriptionCard description={task.description} />
                      </div>
                      
                      {/* Task Photos Section */}
                      {task.photos && task.photos.length > 0 && (
                        <div className="pt-3 border-t border-border mb-3">
                          <TaskPhotosCard photos={task.photos} onPhotoClick={url => setSelectedImageUrl(url)} onShowAll={() => setIsPhotoGalleryOpen(true)} />
                        </div>
                      )}
                      
                      {/* Posted By Section */}
                      {task.postedBy && (
                        <div className="pt-3 border-t border-border">
                          <div className="flex items-center space-x-2">
                            <Avatar className="w-8 h-8 flex-shrink-0">
                              <AvatarImage src={task.postedBy.avatar} alt={task.postedBy.name} />
                              <AvatarFallback className="text-xs">
                                {task.postedBy.name.split(' ').map(n => n.charAt(0)).join('').slice(0, 2).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="text-xs font-medium text-foreground">Posted by {task.postedBy.name}</p>
                              <div className="flex items-center text-xs text-muted-foreground">
                                <User className="mr-1 h-3 w-3" />
                                <span>Client</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </section>

                  {/* Task Location Card */}
                  {!task.isRemote && (
                    <section className="px-[5px] md:px-0">
                      <TaskLocationCard location={task.location} mapUrl={task.mapUrl} />
                    </section>
                  )}

                  {/* Cancellation Info */}
                  <section className="px-[5px]">
                    <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                      <div className="flex items-center space-x-3 mb-3">
                        <div className="w-10 h-10 bg-muted rounded-lg flex items-center justify-center">
                          <X className="h-5 w-5 text-muted-foreground" />
                        </div>
                        <div>
                          <h2 className="font-semibold text-foreground">Cancellation Complete</h2>
                          <p className="text-xs text-muted-foreground">This task has been cancelled</p>
                        </div>
                      </div>

                      <div className="p-3 bg-muted rounded-lg">
                        <p className="text-sm text-muted-foreground">
                          This task has been cancelled. The client's payment has been refunded. You can browse other available tasks.
                        </p>
                      </div>
                    </div>
                  </section>

                  {/* Your Bid */}
                  {acceptedBid && (
                    <section className="px-[5px]">
                      <Card className="bg-card border-border">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-sm font-semibold text-foreground">Your Accepted Bid</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                            <span className="text-sm text-muted-foreground">Bid Amount</span>
                            <span className="text-xl font-bold text-foreground">R{acceptedBid.amount}</span>
                          </div>
                          {acceptedBid.message && (
                            <div className="pt-3 border-t border-border">
                              <p className="text-xs font-medium text-muted-foreground mb-2">Your Message</p>
                              <p className="text-sm text-foreground leading-relaxed">{acceptedBid.message}</p>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </section>
                  )}
                </main>
              </div>;
        }

        // ====================
        // DISPUTED STATUS - Client View
        // ====================
        if (isTaskOwner && task.status === "disputed") {
          const taskDispute = disputes?.find(d => d.context_type === 'task' && d.context_id === task.id);
          const isDisputeOpener = taskDispute?.opener_id === currentUserId;
          
          return <div className="min-h-screen bg-background pb-12 md:pb-8 pt-[57px] md:pt-0">
                <main className="flex flex-col gap-2 px-[5px] md:max-w-7xl md:mx-auto md:px-6 md:py-8">
                  {/* Status Banner */}
                  <section className="px-[5px]">
                    <Card className="bg-destructive/5 border-destructive/20">
                      <div className="px-4 py-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-destructive/10 rounded-full flex items-center justify-center">
                            <AlertCircle className="h-5 w-5 text-destructive" />
                          </div>
                          <div className="flex-1">
                            <h3 className="font-semibold text-destructive">Task Under Dispute</h3>
                            <p className="text-xs text-destructive/80">
                              {taskDispute?.status === 'open' 
                                ? 'This dispute is being reviewed by our team' 
                                : 'This dispute has been resolved'}
                            </p>
                          </div>
                        </div>
                      </div>
                    </Card>
                  </section>

                  {/* Combined Task Info Card */}
                  <section className="px-[5px] md:px-0">
                    <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                      {/* Task Title Section */}
                      <div className="mb-3">
                        <TaskTitleCard title={task.title} budget={task.budget} location={task.location} isRemote={task.isRemote} category={task.category} timeAgo={task.timeAgo} totalBidCount={totalBidCount} isAssigned={isTaskAssigned} />
                      </div>
                      
                      {/* Task Description Section */}
                      <div className="pt-3 border-t border-border mb-3">
                        <TaskDescriptionCard description={task.description} />
                      </div>
                      
                      {/* Task Photos Section */}
                      {task.photos && task.photos.length > 0 && (
                        <div className="pt-3 border-t border-border mb-3">
                          <TaskPhotosCard photos={task.photos} onPhotoClick={url => setSelectedImageUrl(url)} onShowAll={() => setIsPhotoGalleryOpen(true)} />
                        </div>
                      )}
                      
                      {/* Posted By Section */}
                      {task.postedBy && (
                        <div className="pt-3 border-t border-border">
                          <div className="flex items-center space-x-2">
                            <Avatar className="w-8 h-8 flex-shrink-0">
                              <AvatarImage src={task.postedBy.avatar} alt={task.postedBy.name} />
                              <AvatarFallback className="text-xs">
                                {task.postedBy.name.split(' ').map(n => n.charAt(0)).join('').slice(0, 2).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="text-xs font-medium text-foreground">Posted by {task.postedBy.name}</p>
                              <div className="flex items-center text-xs text-muted-foreground">
                                <User className="mr-1 h-3 w-3" />
                                <span>Client</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </section>

                  {/* Task Location Card */}
                  {!task.isRemote && (
                    <section className="px-[5px] md:px-0">
                      <TaskLocationCard location={task.location} mapUrl={task.mapUrl} />
                    </section>
                  )}

                  {/* Dispute Details */}
                  {taskDispute && (
                    <section className="px-[5px]">
                      <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                        <div className="flex items-center space-x-3 mb-3">
                          <div className="w-10 h-10 bg-destructive/10 rounded-lg flex items-center justify-center">
                            <AlertCircle className="h-5 w-5 text-destructive" />
                          </div>
                          <div>
                            <h2 className="font-semibold text-foreground">Dispute Details</h2>
                            <p className="text-xs text-muted-foreground">
                              Opened {formatDistanceToNow(new Date(taskDispute.created_at), { addSuffix: true })}
                            </p>
                          </div>
                        </div>

                        <div className="space-y-3">
                          {/* Dispute Status */}
                          <div className="p-3 bg-muted rounded-lg">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-sm font-medium text-foreground">Status</span>
                              <Badge className={taskDispute.status === 'open' ? 'bg-destructive/10 text-destructive' : 'bg-success/10 text-success'}>
                                {taskDispute.status === 'open' ? 'Under Review' : 'Resolved'}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground">
                              {isDisputeOpener ? 'You opened this dispute' : 'The tasker opened this dispute'}
                            </p>
                          </div>

                          {/* Dispute Reason */}
                          <div className="p-3 bg-muted rounded-lg">
                            <p className="text-xs font-medium text-muted-foreground mb-2">Reason for Dispute</p>
                            <p className="text-sm text-foreground whitespace-pre-wrap">
                              {taskDispute.reason}
                            </p>
                          </div>

                          {/* Evidence Photos */}
                          {taskDispute.evidence_urls && taskDispute.evidence_urls.length > 0 && (
                            <div className="p-3 bg-muted rounded-lg">
                              <p className="text-xs font-medium text-muted-foreground mb-2">Evidence Provided</p>
                              <div className="grid grid-cols-2 gap-2">
                                {taskDispute.evidence_urls.slice(0, 4).map((url, idx) => (
                                  <div 
                                    key={idx} 
                                    className="aspect-square rounded-lg overflow-hidden cursor-pointer hover:opacity-80 transition-opacity"
                                    onClick={() => isSafeImageUrl(url) && setSelectedImageUrl(url)}
                                  >
                                    {isSafeImageUrl(url) ? (
                                      <img 
                                        src={url} 
                                        alt={`Evidence ${idx + 1}`} 
                                        className="w-full h-full object-cover" 
                                      />
                                    ) : (
                                      <div className="w-full h-full bg-destructive/10 flex items-center justify-center">
                                        <AlertTriangle className="h-6 w-6 text-destructive" />
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                              {taskDispute.evidence_urls.length > 4 && (
                                <p className="text-xs text-muted-foreground mt-2">
                                  +{taskDispute.evidence_urls.length - 4} more images
                                </p>
                              )}
                            </div>
                          )}

                          {/* Resolution (if resolved) */}
                          {taskDispute.status === 'resolved' && taskDispute.resolution && (
                            <div className="p-3 bg-success/5 rounded-lg border border-success/20">
                              <p className="text-xs font-medium text-muted-foreground mb-2">Resolution</p>
                              <p className="text-sm text-foreground whitespace-pre-wrap">
                                {taskDispute.resolution}
                              </p>
                              <p className="text-xs text-muted-foreground mt-2">
                                Resolved {formatDistanceToNow(new Date(taskDispute.resolved_at!), { addSuffix: true })}
                              </p>
                            </div>
                          )}

                          {/* Pending Review Notice */}
                          {taskDispute.status === 'open' && (
                            <div className="p-3 bg-warning/5 rounded-lg border border-warning/20">
                              <div className="flex items-center space-x-2 text-warning">
                                <Clock className="h-4 w-4" />
                                <p className="text-sm font-medium">Under Review</p>
                              </div>
                              <p className="text-xs text-muted-foreground mt-2">
                                Our team is reviewing this dispute. Both parties will be notified once a resolution is reached. Typical resolution time is 2-5 business days.
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </section>
                  )}

                  {/* Escrow Status */}
                  {escrowDetails && (
                    <section className="px-[5px]">
                      <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                        <div className="flex items-center space-x-3 mb-3">
                          <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                            <Shield className="h-5 w-5 text-primary" />
                          </div>
                          <div>
                            <h2 className="font-semibold text-foreground">Escrow Status</h2>
                            <p className="text-xs text-muted-foreground">Funds held securely</p>
                          </div>
                        </div>

                        <div className="p-3 bg-muted rounded-lg">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium text-foreground">Amount in Escrow</span>
                            <span className="text-lg font-bold text-foreground">R{escrowDetails.amount}</span>
                          </div>
                          <div className="flex items-center text-xs text-muted-foreground">
                            <Shield className="h-3 w-3 mr-2 text-primary" />
                            <span>Funds will be allocated based on dispute resolution</span>
                          </div>
                        </div>
                      </div>
                    </section>
                  )}

                  {/* Assigned Tasker */}
                  {acceptedBid && acceptedBid.profiles && (
                    <section className="px-[5px]">
                      <AssignedTaskerCard 
                        tasker={acceptedBid.profiles} 
                        bidAmount={acceptedBid.amount} 
                        bidMessage={acceptedBid.message} 
                        timeEstimate={(acceptedBid as any).time_estimate} 
                        onMessageClick={() => navigate(`/messages?task=${task.id}`)} 
                        showMessageButton={true}
                        title="Assigned Tasker" 
                        etaDays={acceptedBid.eta_days} 
                      />
                    </section>
                  )}
                </main>
              </div>;
        }

        // ====================
        // DISPUTED STATUS - Tasker View
        // ====================
        if (isAcceptedTasker && task.status === "disputed") {
          const taskDispute = disputes?.find(d => d.context_type === 'task' && d.context_id === task.id);
          const isDisputeOpener = taskDispute?.opener_id === currentUserId;
          
          return <div className="min-h-screen bg-background pb-12 md:pb-8 pt-[57px] md:pt-0">
                <main className="flex flex-col gap-2 px-[5px] md:max-w-7xl md:mx-auto md:px-6 md:py-8">
                  {/* Status Banner */}
                  <section className="px-[5px]">
                    <Card className="bg-destructive/5 border-destructive/20">
                      <div className="px-4 py-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-destructive/10 rounded-full flex items-center justify-center">
                            <AlertCircle className="h-5 w-5 text-destructive" />
                          </div>
                          <div className="flex-1">
                            <h3 className="font-semibold text-destructive">Task Under Dispute</h3>
                            <p className="text-xs text-destructive/80">
                              {taskDispute?.status === 'open' 
                                ? 'This dispute is being reviewed by our team' 
                                : 'This dispute has been resolved'}
                            </p>
                          </div>
                        </div>
                      </div>
                    </Card>
                  </section>

                  {/* Combined Task Info Card */}
                  <section className="px-[5px] md:px-0">
                    <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                      {/* Task Title Section */}
                      <div className="mb-3">
                        <TaskTitleCard title={task.title} budget={task.budget} location={task.location} isRemote={task.isRemote} category={task.category} timeAgo={task.timeAgo} totalBidCount={totalBidCount} isAssigned={isTaskAssigned} />
                      </div>
                      
                      {/* Task Description Section */}
                      <div className="pt-3 border-t border-border mb-3">
                        <TaskDescriptionCard description={task.description} />
                      </div>
                      
                      {/* Task Photos Section */}
                      {task.photos && task.photos.length > 0 && (
                        <div className="pt-3 border-t border-border mb-3">
                          <TaskPhotosCard photos={task.photos} onPhotoClick={url => setSelectedImageUrl(url)} onShowAll={() => setIsPhotoGalleryOpen(true)} />
                        </div>
                      )}
                      
                      {/* Posted By Section */}
                      {task.postedBy && (
                        <div className="pt-3 border-t border-border">
                          <div className="flex items-center space-x-2">
                            <Avatar className="w-8 h-8 flex-shrink-0">
                              <AvatarImage src={task.postedBy.avatar} alt={task.postedBy.name} />
                              <AvatarFallback className="text-xs">
                                {task.postedBy.name.split(' ').map(n => n.charAt(0)).join('').slice(0, 2).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="text-xs font-medium text-foreground">Posted by {task.postedBy.name}</p>
                              <div className="flex items-center text-xs text-muted-foreground">
                                <User className="mr-1 h-3 w-3" />
                                <span>Client</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </section>

                  {/* Task Location Card */}
                  {!task.isRemote && (
                    <section className="px-[5px] md:px-0">
                      <TaskLocationCard location={task.location} mapUrl={task.mapUrl} />
                    </section>
                  )}

                  {/* Dispute Details */}
                  {taskDispute && (
                    <section className="px-[5px]">
                      <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                        <div className="flex items-center space-x-3 mb-3">
                          <div className="w-10 h-10 bg-destructive/10 rounded-lg flex items-center justify-center">
                            <AlertCircle className="h-5 w-5 text-destructive" />
                          </div>
                          <div>
                            <h2 className="font-semibold text-foreground">Dispute Details</h2>
                            <p className="text-xs text-muted-foreground">
                              Opened {formatDistanceToNow(new Date(taskDispute.created_at), { addSuffix: true })}
                            </p>
                          </div>
                        </div>

                        <div className="space-y-3">
                          {/* Dispute Status */}
                          <div className="p-3 bg-muted rounded-lg">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-sm font-medium text-foreground">Status</span>
                              <Badge className={taskDispute.status === 'open' ? 'bg-destructive/10 text-destructive' : 'bg-success/10 text-success'}>
                                {taskDispute.status === 'open' ? 'Under Review' : 'Resolved'}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground">
                              {isDisputeOpener ? 'You opened this dispute' : 'The client opened this dispute'}
                            </p>
                          </div>

                          {/* Dispute Reason */}
                          <div className="p-3 bg-muted rounded-lg">
                            <p className="text-xs font-medium text-muted-foreground mb-2">Reason for Dispute</p>
                            <p className="text-sm text-foreground whitespace-pre-wrap">
                              {taskDispute.reason}
                            </p>
                          </div>

                          {/* Evidence Photos */}
                          {taskDispute.evidence_urls && taskDispute.evidence_urls.length > 0 && (
                            <div className="p-3 bg-muted rounded-lg">
                              <p className="text-xs font-medium text-muted-foreground mb-2">Evidence Provided</p>
                              <div className="grid grid-cols-2 gap-2">
                                {taskDispute.evidence_urls.slice(0, 4).map((url, idx) => (
                                  <div 
                                    key={idx} 
                                    className="aspect-square rounded-lg overflow-hidden cursor-pointer hover:opacity-80 transition-opacity"
                                    onClick={() => setSelectedImageUrl(url)}
                                  >
                                    <img 
                                      src={url} 
                                      alt={`Evidence ${idx + 1}`} 
                                      className="w-full h-full object-cover" 
                                    />
                                  </div>
                                ))}
                              </div>
                              {taskDispute.evidence_urls.length > 4 && (
                                <p className="text-xs text-muted-foreground mt-2">
                                  +{taskDispute.evidence_urls.length - 4} more images
                                </p>
                              )}
                            </div>
                          )}

                          {/* Resolution (if resolved) */}
                          {taskDispute.status === 'resolved' && taskDispute.resolution && (
                            <div className="p-3 bg-success/5 rounded-lg border border-success/20">
                              <p className="text-xs font-medium text-muted-foreground mb-2">Resolution</p>
                              <p className="text-sm text-foreground whitespace-pre-wrap">
                                {taskDispute.resolution}
                              </p>
                              <p className="text-xs text-muted-foreground mt-2">
                                Resolved {formatDistanceToNow(new Date(taskDispute.resolved_at!), { addSuffix: true })}
                              </p>
                            </div>
                          )}

                          {/* Pending Review Notice */}
                          {taskDispute.status === 'open' && (
                            <div className="p-3 bg-warning/5 rounded-lg border border-warning/20">
                              <div className="flex items-center space-x-2 text-warning">
                                <Clock className="h-4 w-4" />
                                <p className="text-sm font-medium">Under Review</p>
                              </div>
                              <p className="text-xs text-muted-foreground mt-2">
                                Our team is reviewing this dispute. Both parties will be notified once a resolution is reached. Typical resolution time is 2-5 business days.
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </section>
                  )}

                  {/* Escrow Status */}
                  {escrowDetails && (
                    <section className="px-[5px]">
                      <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                        <div className="flex items-center space-x-3 mb-3">
                          <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                            <Shield className="h-5 w-5 text-primary" />
                          </div>
                          <div>
                            <h2 className="font-semibold text-foreground">Escrow Status</h2>
                            <p className="text-xs text-muted-foreground">Funds held securely</p>
                          </div>
                        </div>

                        <div className="p-3 bg-muted rounded-lg">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium text-foreground">Amount in Escrow</span>
                            <span className="text-lg font-bold text-foreground">R{escrowDetails.amount}</span>
                          </div>
                          <div className="flex items-center text-xs text-muted-foreground">
                            <Shield className="h-3 w-3 mr-2 text-primary" />
                            <span>Funds will be allocated based on dispute resolution</span>
                          </div>
                        </div>
                      </div>
                    </section>
                  )}

                  {/* Your Bid */}
                  {acceptedBid && (
                    <section className="px-[5px]">
                      <Card className="bg-card border-border">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-sm font-semibold text-foreground">Your Accepted Bid</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                            <span className="text-sm text-muted-foreground">Bid Amount</span>
                            <span className="text-xl font-bold text-foreground">R{acceptedBid.amount}</span>
                          </div>
                          {acceptedBid.message && (
                            <div className="pt-3 border-t border-border">
                              <p className="text-xs font-medium text-muted-foreground mb-2">Your Message</p>
                              <p className="text-sm text-foreground leading-relaxed">{acceptedBid.message}</p>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </section>
                  )}

                  {/* Contact Support */}
                  <section className="px-[5px]">
                    <div className="bg-card rounded-lg p-4 shadow-card border border-border">
                      <div className="flex items-center space-x-3 mb-3">
                        <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                          <MessageSquare className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <h2 className="font-semibold text-foreground">Need Help?</h2>
                          <p className="text-xs text-muted-foreground">Contact our support team</p>
                        </div>
                      </div>

                      <Button 
                        variant="outline" 
                        className="w-full"
                        onClick={() => navigate('/profile?tab=support')}
                      >
                        <MessageSquare className="h-4 w-4 mr-2" />
                        Contact Support
                      </Button>
                    </div>
                  </section>
                </main>
              </div>;
        }

        return null;
      })()}

        {/* Modals */}
        <CompletionEvidenceModal open={isEvidenceModalOpen} onOpenChange={setIsEvidenceModalOpen} taskId={task.id} onSubmit={handleRequestCompletion} isSubmitting={requestCompletion.isPending} />

        <DeclineCompletionModal open={isDeclineModalOpen} onOpenChange={setIsDeclineModalOpen} onAmendment={handleDeclineAmendment} onDispute={handleDeclineDispute} isSubmitting={createAmendment.isPending || createDispute.isPending} taskId={task.id} />

        {/* Photo Viewer Dialog */}
        <Dialog open={!!selectedImageUrl} onOpenChange={open => !open && setSelectedImageUrl(null)}>
          <DialogContent className="max-w-4xl">
            <DialogHeader>
              <DialogTitle>Task Photo</DialogTitle>
            </DialogHeader>
            {selectedImageUrl && <div className="relative w-full aspect-video">
                <img src={selectedImageUrl} alt="Task photo" className="w-full h-full object-contain rounded-lg" />
              </div>}
          </DialogContent>
        </Dialog>

        {/* Bid Submission Loading Overlay - Rendered at parent level */}
        <LoadingOverlay isOpen={bidSubmissionLoading.isLoading} message={bidSubmissionLoading.message} />

        {/* Bid Submission Dialog */}
        {isMobile ? <Drawer open={isBidDialogOpen} onOpenChange={setIsBidDialogOpen}>
            <DrawerContent className="h-[95vh]">
              <DrawerHeader className="px-6">
                <DrawerTitle>Submit Your Offer</DrawerTitle>
                <DrawerDescription>Provide your best offer for this task</DrawerDescription>
              </DrawerHeader>
              <BidSubmissionForm taskId={task.id} taskBudget={task.budget} taskTitle={task.title} taskLocation={task.location} onSuccess={() => setIsBidDialogOpen(false)} onClose={() => setIsBidDialogOpen(false)} onLoadingChange={(isLoading, message) => setBidSubmissionLoading({ isLoading, message: message || '' })} isMobile={true} />
            </DrawerContent>
          </Drawer> : <Dialog open={isBidDialogOpen} onOpenChange={setIsBidDialogOpen}>
            <DialogContent className="max-w-2xl max-h-[90vh]">
              <DialogHeader>
                <DialogTitle>Submit Your Offer</DialogTitle>
                <DialogDescription>Provide your best offer for this task</DialogDescription>
              </DialogHeader>
              <BidSubmissionForm taskId={task.id} taskBudget={task.budget} taskTitle={task.title} taskLocation={task.location} onSuccess={() => setIsBidDialogOpen(false)} onClose={() => setIsBidDialogOpen(false)} onLoadingChange={(isLoading, message) => setBidSubmissionLoading({ isLoading, message: message || '' })} isMobile={false} />
            </DialogContent>
          </Dialog>}

        {/* Bids Management Dialog/Drawer */}
        {isTaskOwner && (isMobile ? <Drawer open={bidsExpanded} onOpenChange={setBidsExpanded}>
              <DrawerContent className="max-h-[90vh]">
                <DrawerHeader>
                  <DrawerTitle>Review Bids ({totalBidCount})</DrawerTitle>
                  <DrawerDescription>Select the best tasker for your job</DrawerDescription>
                </DrawerHeader>
                <ScrollArea className="h-[70vh] px-4">
                  <div className="space-y-2 pb-6">
                    {bids?.map((bid, index) => <div key={bid.id} onClick={() => navigate(`/bid/${bid.id}?taskId=${task.id}`)} className={cn("rounded-lg p-4 border cursor-pointer hover:opacity-90 transition-opacity", index === 0 && bid.status === "pending" ? "bg-success/10 border-success/20" : "bg-card border-border")}>
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center space-x-3">
                            <Avatar className="w-12 h-12">
                              <AvatarImage src={bid.profiles?.avatar_url || ""} />
                              <AvatarFallback>
                                {bid.profiles?.first_name?.[0]}
                                {bid.profiles?.last_name?.[0]}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <div className="font-semibold text-foreground">
                                {bid.profiles?.first_name} {bid.profiles?.last_name}
                              </div>
                              <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                                <Star className="h-3 w-3 text-warning fill-warning" />
                                <span>{bid.profiles?.rating ? Number(bid.profiles.rating).toFixed(1) : "New"}</span>
                                <span>•</span>
                                <span>{bid.profiles?.total_reviews || 0} reviews</span>
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className={cn("text-xl font-bold", index === 0 && bid.status === "pending" ? "text-success" : "text-foreground")}>
                              R{bid.amount}
                            </div>
                            {index === 0 && bid.status === "pending" && <div className="text-xs text-success font-medium">Best Value</div>}
                            <div className="text-xs text-muted-foreground">
                              {formatDistanceToNow(new Date(bid.created_at), {
                        addSuffix: true
                      })}
                            </div>
                          </div>
                        </div>

                        {bid.message && <div className="mb-3 p-3 bg-muted rounded-lg">
                            <p className="text-sm text-muted-foreground italic">"{bid.message}"</p>
                          </div>}

                        {bid.status === "pending" && <div className="flex space-x-2">
                            <Button className="flex-1 h-12" onClick={() => handleAcceptBid(bid.id)} disabled={processingBid}>
                              Accept Bid
                            </Button>
                            <Button variant="outline" className="h-12" onClick={() => handleRejectBid(bid.id)} disabled={processingBid}>
                              Decline
                            </Button>
                          </div>}

                        {bid.status === "accepted" && <Badge className="bg-success/10 text-success border-success/20">
                            <Check className="h-3 w-3 mr-1" />
                            Accepted
                          </Badge>}

                        {bid.status === "rejected" && <Badge className="bg-gray-100 text-gray-600">Declined</Badge>}
                      </div>)}
                  </div>
                </ScrollArea>
              </DrawerContent>
            </Drawer> : <Dialog open={bidsExpanded} onOpenChange={setBidsExpanded}>
              <DialogContent className="max-w-2xl max-h-[80vh]">
                <DialogHeader>
                  <DialogTitle>Review Bids ({totalBidCount})</DialogTitle>
                  <DialogDescription>Select the best tasker for your job</DialogDescription>
                </DialogHeader>
                <ScrollArea className="max-h-[60vh]">
                  <div className="space-y-2 pr-4">
                    {bids?.map((bid, index) => <div key={bid.id} onClick={() => navigate(`/bid/${bid.id}?taskId=${task.id}`)} className={cn("rounded-lg p-4 border cursor-pointer hover:opacity-90 transition-opacity", index === 0 && bid.status === "pending" ? "bg-success/10 border-success/20" : "bg-card border-border")}>
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center space-x-3">
                            <Avatar className="w-12 h-12">
                              <AvatarImage src={bid.profiles?.avatar_url || ""} />
                              <AvatarFallback>
                                {bid.profiles?.first_name?.[0]}
                                {bid.profiles?.last_name?.[0]}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <div className="font-semibold text-foreground">
                                {bid.profiles?.first_name} {bid.profiles?.last_name}
                              </div>
                              <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                                <Star className="h-3 w-3 text-warning fill-warning" />
                                <span>{bid.profiles?.rating ? Number(bid.profiles.rating).toFixed(1) : "New"}</span>
                                <span>•</span>
                                <span>{bid.profiles?.total_reviews || 0} reviews</span>
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className={cn("text-xl font-bold", index === 0 && bid.status === "pending" ? "text-success" : "text-foreground")}>
                              R{bid.amount}
                            </div>
                            {index === 0 && bid.status === "pending" && <div className="text-xs text-success font-medium">Best Value</div>}
                            <div className="text-xs text-muted-foreground">
                              {formatDistanceToNow(new Date(bid.created_at), {
                        addSuffix: true
                      })}
                            </div>
                          </div>
                        </div>

                        {bid.message && <div className="mb-3 p-3 bg-muted rounded-lg">
                            <p className="text-sm text-muted-foreground italic">"{bid.message}"</p>
                          </div>}

                        {bid.status === "pending" && <div className="flex space-x-2">
                            <Button className="flex-1 h-12" onClick={() => handleAcceptBid(bid.id)} disabled={processingBid}>
                              Accept Bid
                            </Button>
                            <Button variant="outline" className="h-12" onClick={() => handleRejectBid(bid.id)} disabled={processingBid}>
                              Decline
                            </Button>
                          </div>}

                        {bid.status === "accepted" && <Badge className="bg-success/10 text-success border-success/20">
                            <Check className="h-3 w-3 mr-1" />
                            Accepted
                          </Badge>}

                        {bid.status === "rejected" && <Badge className="bg-gray-100 text-gray-600">Declined</Badge>}
                      </div>)}
                  </div>
                </ScrollArea>
              </DialogContent>
            </Dialog>)}

        <PhotoGalleryModal open={isPhotoGalleryOpen} onOpenChange={setIsPhotoGalleryOpen} photos={task.photos || []} taskTitle={task.title} />

        <LoadingOverlay isOpen={processingBid || isStartingTask || completeTaskStage !== 'idle' || requestCompletion.isPending || cancelTask.isPending || respondToAmendment.isPending || createAmendment.isPending || createDispute.isPending || updateBidStatus.isPending} message={processingBid ? loadingMessage : isStartingTask ? "Starting task..." : completeTaskStage === 'completing' ? "Completing task..." : completeTaskStage === 'releasing' ? "Releasing funds..." : completeTaskStage === 'done' ? "Payment released! 🎉" : requestCompletion.isPending ? "Submitting completion..." : createDispute.isPending ? "Opening dispute..." : cancelTask.isPending ? "Cancelling task..." : createAmendment.isPending ? "Submitting request..." : respondToAmendment.isPending ? "Responding to amendment..." : updateBidStatus.isPending ? "Processing bid..." : "Processing..."} />

        <PhotoGalleryModal open={isEvidenceGalleryOpen} onOpenChange={setIsEvidenceGalleryOpen} photos={evidencePhotos} taskTitle="Evidence Photos" />
        
        {/* Message Sheet */}
        <Sheet open={isMessageSheetOpen} onOpenChange={setIsMessageSheetOpen}>
          <SheetContent side="right" className="w-full sm:max-w-2xl p-0 flex flex-col">
            <TaskMessageThread 
              taskId={task.id} 
              taskTitle={task.title}
              onBack={() => setIsMessageSheetOpen(false)}
            />
          </SheetContent>
        </Sheet>
      </div>
    </>;
};