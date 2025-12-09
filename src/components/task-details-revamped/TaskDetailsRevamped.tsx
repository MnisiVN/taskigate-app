import { useState, useEffect } from "react";
import { ArrowLeft, FileText, MapPin, CheckSquare, User, Gavel, MessageSquare, CreditCard, CheckCircle, AlertCircle, Shield, Clock, X, Timer, Star, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription } from "@/components/ui/drawer";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { LoadingOverlay } from "@/components/ui/loading-overlay";
import { TaskPhotoCarousel } from "./TaskPhotoCarousel";
import { TaskTitleSection } from "./TaskTitleSection";
import { TaskPricingSection } from "./TaskPricingSection";
import { TaskSection } from "./TaskSection";
import { TaskStickyBottomBar } from "./TaskStickyBottomBar";
import { TaskClientCard } from "./TaskClientCard";
import { TaskStatusBanner } from "./TaskStatusBanner";
import { TaskBidsPreview } from "./TaskBidsPreview";
import { TaskLocationCard } from "@/components/task-details/TaskLocationCard";

import { TaskMessageThread } from "@/components/TaskMessageThread";
import { BidSubmissionForm } from "@/components/BidSubmissionForm";
import { BecomeTaskerInvite } from "@/components/BecomeTaskerInvite";
import { PhotoGalleryModal } from "@/components/PhotoGalleryModal";
import { CompletionEvidenceModal } from "@/components/CompletionEvidenceModal";
import { DeclineCompletionModal } from "@/components/DeclineCompletionModal";
import { AmendmentResponseSheet } from "@/components/AmendmentResponseSheet";
import { useBids, useUpdateBidStatus } from "@/hooks/useBids";
import { useEscrow } from "@/hooks/useEscrow";
import { useCompleteTask } from "@/hooks/useCompleteTask";
import { useRequestCompletion } from "@/hooks/useRequestCompletion";
import { useDispute } from "@/hooks/useDispute";
import { useDisputes } from "@/hooks/useDisputes";
import { useCancelTask } from "@/hooks/useCancelTask";
import { useCreateAmendment, useAmendments, useRespondToAmendment } from "@/hooks/useAmendment";
import { useStartTask } from "@/hooks/useStartTask";
import { usePlatformSettings } from "@/hooks/usePlatformSettings";
import { useAuth } from "@/contexts/AuthContext";
import { useIsMobile } from "@/hooks/use-mobile";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { formatDistanceToNow, differenceInMilliseconds } from "date-fns";

interface TaskDetailsRevampedProps {
  task: {
    id: string;
    title: string;
    description: string;
    budget: string;
    location: string;
    category: string;
    categorySlug?: string;
    timeAgo: string;
    bids: number;
    isRemote: boolean;
    isUrgent?: boolean;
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
      type?: string;
      content?: string;
      url?: string;
    }>;
    completion_requested_at?: string;
    review_deadline?: string;
    updated_at?: string;
  };
  onBack?: () => void;
}

export const TaskDetailsRevamped = ({ task, onBack }: TaskDetailsRevampedProps) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  
  // State
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isTaskOwner, setIsTaskOwner] = useState(false);
  const [isTasker, setIsTasker] = useState(false);
  const [isAssignedTasker, setIsAssignedTasker] = useState(false);
  const [totalBidCount, setTotalBidCount] = useState<number>(0);
  const [processingBid, setProcessingBid] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("Processing...");
  const [startTaskMessage, setStartTaskMessage] = useState("Starting task...");
  const [autoApprovalTimer, setAutoApprovalTimer] = useState<string>("");
  const [disputeReason, setDisputeReason] = useState("");
  const [isDisputeDialogOpen, setIsDisputeDialogOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false);
  const [amendmentResponse, setAmendmentResponse] = useState("");
  const [selectedAmendmentId, setSelectedAmendmentId] = useState<string | null>(null);
  const [isAmendmentSheetOpen, setIsAmendmentSheetOpen] = useState(false);
  
  // Modals
  const [isPhotoGalleryOpen, setIsPhotoGalleryOpen] = useState(false);
  const [selectedPhotoUrl, setSelectedPhotoUrl] = useState<string | null>(null);
  const [isBidDialogOpen, setIsBidDialogOpen] = useState(false);
  const [bidsExpanded, setBidsExpanded] = useState(false);
  const [isMessageSheetOpen, setIsMessageSheetOpen] = useState(false);
  const [isEvidenceModalOpen, setIsEvidenceModalOpen] = useState(false);
  const [isDeclineModalOpen, setIsDeclineModalOpen] = useState(false);
  const [locationDistance, setLocationDistance] = useState<number | null>(null);
  
  // Hooks
  const { data: bids, isLoading: bidsLoading } = useBids(task.id, true);
  const { escrow: escrowDetails } = useEscrow(task.id);
  const { data: amendments } = useAmendments(task.id);
  const { data: disputes } = useDisputes();
  const updateBidStatus = useUpdateBidStatus();
  const completeTask = useCompleteTask();
  const requestCompletion = useRequestCompletion();
  const createDispute = useDispute();
  const createAmendment = useCreateAmendment();
  const respondToAmendment = useRespondToAmendment();
  const cancelTask = useCancelTask();
  const { loadingStage, mutation: startTask } = useStartTask();
  const { data: platformSettings } = usePlatformSettings();
  const platformFeePercent = platformSettings?.platformFeePercent || 8;

  // Timer display for awaiting_review (24-hour auto-approval window)
  useEffect(() => {
    if ((task.status !== "awaiting_review" && task.status !== "completion_requested") || !isTaskOwner) {
      setAutoApprovalTimer("");
      return;
    }

    // Check if there's a pending amendment - if so, stop the timer
    const hasPendingAmendment = amendments?.some(a => a.status === "pending");
    if (hasPendingAmendment) {
      setAutoApprovalTimer("");
      return;
    }

    const completionRequestedAt = task.completion_requested_at;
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
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);
      setAutoApprovalTimer(`${hours}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [task.status, task.completion_requested_at, isTaskOwner, amendments]);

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

  // Initialize user state
  useEffect(() => {
    const initializeUser = async () => {
      if (!user) return;
      setCurrentUserId(user.id);
      setIsTaskOwner(user.id === task.client_id);

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("user_id", user.id)
        .single();
      setIsTasker(profile?.role === "tasker" || profile?.role === "admin");

      const acceptedBid = bids?.find(bid => bid.status === "accepted");
      setIsAssignedTasker(!!acceptedBid && acceptedBid.tasker_id === user.id);
    };

    const fetchBidCount = async () => {
      const { data, error } = await supabase.rpc("get_task_bid_count", {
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
  const canBid = !bidsLoading && currentUserId && !isTaskOwner && !userBid && task.status === "open" && isTasker;
  const shouldShowBecomeTaskerInvite = !bidsLoading && currentUserId && !isTaskOwner && !userBid && task.status === "open" && !isTasker;
  const pendingAmendment = amendments?.find(a => a.status === "pending");
  const taskDispute = disputes?.find(d => d.context_type === 'task' && d.context_id === task.id);

  // Calculate earnings for tasker
  const taskerEarnings = acceptedBid ? acceptedBid.amount * (1 - platformFeePercent / 100) : 0;
  const platformFee = acceptedBid ? acceptedBid.amount * (platformFeePercent / 100) : 0;

  // Handlers
  const handleAcceptBid = async (bidId: string) => {
    setLoadingMessage("Accepting bid...");
    setProcessingBid(true);
    try {
      const result = await updateBidStatus.mutateAsync({ bidId, status: "accepted" });
      if ((result as any)?.data?.tradeSafeId) {
        setLoadingMessage("Preparing checkout...");
        const { data, error } = await supabase.functions.invoke("get-checkout-link", {
          body: { tradeSafeId: (result as any).data.tradeSafeId }
        });
        if (error) throw error;
        if (data?.checkoutUrl) {
          window.location.href = data.checkoutUrl;
          return;
        }
      }
      setProcessingBid(false);
    } catch (error: any) {
      toast.error(error?.message || "Failed to accept bid");
      setProcessingBid(false);
    }
  };

  const handleRejectBid = async (bidId: string) => {
    setProcessingBid(true);
    try {
      await updateBidStatus.mutateAsync({ bidId, status: "rejected" });
    } catch (error: any) {
      toast.error("We couldn't reject this bid. Please try again.");
    } finally {
      setProcessingBid(false);
    }
  };

  const handleStartTask = async () => {
    try {
      await startTask.mutateAsync(task.id);
    } catch (error) {
      // Error handled in hook
    }
  };

  const handleRequestCompletion = async (evidence: any[]) => {
    try {
      await requestCompletion.mutateAsync({ taskId: task.id, evidence });
      setIsEvidenceModalOpen(false);
    } catch (error) {
      // Error handled in hook
    }
  };

  const handleCompleteTask = async () => {
    try {
      await completeTask.mutateAsync(task.id);
    } catch (error) {
      // Error handled in hook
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
      // Error handled in hook
    }
  };

  const handleDeclineDispute = async (data: { reason: string }) => {
    try {
      await createDispute.mutateAsync({
        taskId: task.id,
        reason: data.reason
      });
      setIsDeclineModalOpen(false);
    } catch (error) {
      // Error handled in hook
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
      // Error handled in hook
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
      // Error handled in hook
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
        accepted,
        response: amendmentResponse
      });
      setAmendmentResponse("");
      setSelectedAmendmentId(null);
      setIsAmendmentSheetOpen(false);
    } catch (error) {
      // Error handled in hook
    }
  };

  const handlePayNow = async () => {
    if (!escrowDetails?.provider_ref) {
      toast.error("Payment details not found. Please refresh the page.");
      return;
    }
    if (processingBid) return;
    setProcessingBid(true);
    setLoadingMessage("Loading payment...");
    try {
      const { data, error } = await supabase.functions.invoke("get-checkout-link", {
        body: { tradeSafeId: escrowDetails.provider_ref }
      });
      if (error) throw error;
      if (data?.checkoutUrl) {
        window.location.href = data.checkoutUrl;
        return;
      }
    } catch (error: any) {
      toast.error("We couldn't load the payment page. Please try again.");
      setProcessingBid(false);
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: task.title,
        text: `Check out this task: ${task.title}`,
        url: window.location.href,
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Link copied to clipboard");
    }
  };

  // ====================
  // BOTTOM BAR CONFIG - Comprehensive status-based CTA configurations
  // ====================
  const getBottomBarConfig = () => {
    // ----- OPEN STATUS -----
    // Tasker viewing open task - can bid
    if (task.status === "open" && !isTaskOwner && isTasker && canBid) {
      return {
        budget: task.budget,
        budgetLabel: "Budget",
        primaryAction: {
          label: "Submit Bid",
          icon: <Gavel className="h-5 w-5" />,
          onClick: () => setIsBidDialogOpen(true),
        },
        secondaryAction: {
          icon: <MessageSquare className="h-5 w-5" />,
          onClick: () => setIsMessageSheetOpen(true),
        },
      };
    }

    // Tasker with pending bid
    if (task.status === "open" && !isTaskOwner && userBid) {
      return {
        budget: `R${userBid.amount}`,
        budgetLabel: "Your Bid",
        primaryAction: {
          label: "Bid Submitted",
          icon: <CheckCircle className="h-5 w-5" />,
          onClick: () => {},
          disabled: true,
          variant: "success" as const,
        },
        secondaryAction: {
          icon: <MessageSquare className="h-5 w-5" />,
          onClick: () => setIsMessageSheetOpen(true),
        },
      };
    }

    // Client viewing open task
    if (task.status === "open" && isTaskOwner) {
      return {
        budget: task.budget,
        budgetLabel: "Budget",
        primaryAction: {
          label: `Review Bids (${totalBidCount})`,
          icon: <Gavel className="h-5 w-5" />,
          onClick: () => setBidsExpanded(true),
          disabled: totalBidCount === 0,
        },
      };
    }

    // ----- ASSIGNED STATUS - AWAITING PAYMENT -----
    // Client - Assigned, awaiting payment (escrow pending)
    if (isTaskOwner && task.status === "assigned" && escrowDetails?.status === "pending_deposit") {
      return {
        budget: `R${escrowDetails?.amount || acceptedBid?.amount || 0}`,
        budgetLabel: "Amount Due",
        primaryAction: {
          label: "Pay Now",
          icon: <CreditCard className="h-5 w-5" />,
          onClick: handlePayNow,
          loading: processingBid,
          variant: "success" as const,
        },
        secondaryAction: {
          icon: <MessageSquare className="h-5 w-5" />,
          onClick: () => setIsMessageSheetOpen(true),
        },
      };
    }

    // Tasker - Assigned, awaiting client payment
    if (isAssignedTasker && task.status === "assigned" && escrowDetails?.status === "pending_deposit") {
      return {
        budget: `R${taskerEarnings.toFixed(0)}`,
        budgetLabel: "You'll earn",
        primaryAction: {
          label: "Awaiting Client Payment",
          icon: <Timer className="h-5 w-5" />,
          onClick: () => {},
          disabled: true,
          variant: "warning" as const,
        },
        secondaryAction: {
          icon: <MessageSquare className="h-5 w-5" />,
          onClick: () => setIsMessageSheetOpen(true),
        },
      };
    }

    // ----- FUNDED / READY TO START -----
    // Tasker - Ready to start (funded or assigned with escrow_funded)
    if (isAssignedTasker && (task.status === "funded" || (task.status === "assigned" && escrowDetails?.status === "escrow_funded"))) {
      return {
        budget: `R${taskerEarnings.toFixed(0)}`,
        budgetLabel: "You'll earn",
        primaryAction: {
          label: "Start Task",
          icon: <CheckCircle className="h-5 w-5" />,
          onClick: handleStartTask,
          loading: loadingStage !== "idle",
          variant: "success" as const,
        },
        secondaryAction: {
          icon: <MessageSquare className="h-5 w-5" />,
          onClick: () => setIsMessageSheetOpen(true),
        },
      };
    }

    // Client - Funded/Ready to Start (payment secured, waiting for tasker to start)
    if (isTaskOwner && (task.status === "funded" || (task.status === "assigned" && escrowDetails?.status === "escrow_funded"))) {
      return {
        budget: task.budget,
        budgetLabel: "In Escrow",
        primaryAction: {
          label: `Message ${acceptedBid?.profiles?.first_name || "Tasker"}`,
          icon: <MessageSquare className="h-5 w-5" />,
          onClick: () => setIsMessageSheetOpen(true),
        },
        tertiaryAction: {
          icon: <X className="h-5 w-5" />,
          onClick: () => setIsCancelDialogOpen(true),
        },
      };
    }

    // ----- IN PROGRESS -----
    // Tasker - In progress (can submit completion)
    if (isAssignedTasker && task.status === "in_progress") {
      return {
        budget: `R${taskerEarnings.toFixed(0)}`,
        budgetLabel: "You'll earn",
        primaryAction: {
          label: "Submit Completion",
          icon: <CheckCircle className="h-5 w-5" />,
          onClick: () => setIsEvidenceModalOpen(true),
          variant: "success" as const,
        },
        secondaryAction: {
          icon: <MessageSquare className="h-5 w-5" />,
          onClick: () => setIsMessageSheetOpen(true),
        },
      };
    }

    // Client - In progress (waiting for tasker to complete)
    if (isTaskOwner && task.status === "in_progress") {
      return {
        budget: task.budget,
        budgetLabel: "In Escrow",
        primaryAction: {
          label: `Message ${acceptedBid?.profiles?.first_name || "Tasker"}`,
          icon: <MessageSquare className="h-5 w-5" />,
          onClick: () => setIsMessageSheetOpen(true),
        },
      };
    }

    // ----- AWAITING REVIEW / COMPLETION REQUESTED -----
    // Client - Awaiting review (can approve or decline)
    if (isTaskOwner && (task.status === "awaiting_review" || task.status === "completion_requested")) {
      return {
        budget: task.budget,
        budgetLabel: "Task Amount",
        primaryAction: {
          label: "Approve & Release",
          icon: <CheckCircle className="h-5 w-5" />,
          onClick: handleCompleteTask,
          loading: completeTask.isPending,
          variant: "success" as const,
        },
        secondaryAction: {
          icon: <AlertCircle className="h-5 w-5" />,
          onClick: () => setIsDeclineModalOpen(true),
        },
        tertiaryAction: {
          icon: <MessageSquare className="h-5 w-5" />,
          onClick: () => setIsMessageSheetOpen(true),
        },
      };
    }

    // Tasker - Awaiting review (waiting for client approval)
    if (isAssignedTasker && (task.status === "awaiting_review" || task.status === "completion_requested")) {
      return {
        budget: `R${taskerEarnings.toFixed(0)}`,
        budgetLabel: "Pending Release",
        primaryAction: {
          label: "Awaiting Client Review",
          icon: <Timer className="h-5 w-5" />,
          onClick: () => {},
          disabled: true,
          variant: "warning" as const,
        },
        secondaryAction: {
          icon: <MessageSquare className="h-5 w-5" />,
          onClick: () => setIsMessageSheetOpen(true),
        },
      };
    }

    // ----- AMENDMENT REQUESTED -----
    // Tasker - Amendment requested (needs to respond)
    if (isAssignedTasker && task.status === "amendment_requested" && pendingAmendment) {
      return {
        budget: `R${taskerEarnings.toFixed(0)}`,
        budgetLabel: "Your Earnings",
        primaryAction: {
          label: "Respond to Amendment",
          icon: <FileText className="h-5 w-5" />,
          onClick: () => {
            setSelectedAmendmentId(pendingAmendment.id);
            setIsAmendmentSheetOpen(true);
          },
        },
        secondaryAction: {
          icon: <MessageSquare className="h-5 w-5" />,
          onClick: () => setIsMessageSheetOpen(true),
        },
      };
    }

    // Client - Amendment requested (waiting for tasker response)
    if (isTaskOwner && task.status === "amendment_requested") {
      return {
        budget: task.budget,
        budgetLabel: "Task Amount",
        primaryAction: {
          label: "Awaiting Tasker Response",
          icon: <Timer className="h-5 w-5" />,
          onClick: () => {},
          disabled: true,
          variant: "warning" as const,
        },
        secondaryAction: {
          icon: <MessageSquare className="h-5 w-5" />,
          onClick: () => setIsMessageSheetOpen(true),
        },
      };
    }

    // ----- COMPLETED -----
    // Completed tasks - no primary action needed
    if (task.status === "completed") {
      return null; // No sticky bottom bar for completed tasks
    }

    // ----- DISPUTED -----
    // Disputed tasks - show contact support
    if (task.status === "disputed") {
      return {
        budget: task.budget,
        budgetLabel: "Disputed Amount",
        primaryAction: {
          label: "Contact Support",
          icon: <MessageSquare className="h-5 w-5" />,
          onClick: () => navigate('/profile?tab=support'),
        },
      };
    }

    // ----- CANCELLED -----
    // Cancelled tasks - no action
    if (task.status === "cancelled" || task.status === "cancelled_pending_refund") {
      return null;
    }

    return null;
  };

  const bottomBarConfig = getBottomBarConfig();

  // Get loading overlay message
  const getLoadingMessage = () => {
    if (processingBid) return loadingMessage;
    if (loadingStage !== "idle") return startTaskMessage;
    if (completeTask.isPending) return "Releasing funds...";
    if (requestCompletion.isPending) return "Submitting completion...";
    if (createDispute.isPending) return "Opening dispute...";
    if (cancelTask.isPending) return "Cancelling task...";
    if (createAmendment.isPending) return "Submitting request...";
    if (respondToAmendment.isPending) return "Responding to amendment...";
    if (updateBidStatus.isPending) return "Processing bid...";
    return "Processing...";
  };

  const isLoading = processingBid || loadingStage !== "idle" || completeTask.isPending || requestCompletion.isPending || cancelTask.isPending || respondToAmendment.isPending || createAmendment.isPending || createDispute.isPending || updateBidStatus.isPending;

  return (
    <>
      <LoadingOverlay isOpen={isLoading} message={getLoadingMessage()} />
      
      <div className="min-h-screen bg-background pb-32">
        {/* Mobile Header */}
        {onBack && (
          <div className="md:hidden bg-card border-b border-border fixed top-0 left-0 right-0 z-50">
            <div className="flex items-center gap-3 px-2 py-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={onBack}
                className="h-9 w-9 text-foreground hover:bg-muted"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <h1 className="text-base font-semibold text-foreground truncate">
                Task Details
              </h1>
            </div>
          </div>
        )}

        {/* Desktop Back Button */}
        {onBack && (
          <div className="hidden md:block max-w-4xl mx-auto px-6 pt-6">
            <Button variant="ghost" size="sm" onClick={onBack} className="-ml-2">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to tasks
            </Button>
          </div>
        )}

        <main className={cn("md:max-w-4xl md:mx-auto", onBack && "mt-[36px] md:mt-0")}>
          {/* Photo Carousel - Full Width, attached to header */}
          <TaskPhotoCarousel
            photos={task.photos || []}
            categorySlug={task.categorySlug}
            onPhotoClick={(url) => {
              setSelectedPhotoUrl(url);
              setIsPhotoGalleryOpen(true);
            }}
          />

          {/* Separator between carousel and card */}
          <div className="border-t border-border" />

          {/* Combined Title, Status & Pricing Section */}
          <div className="bg-white dark:bg-card px-4 py-4 space-y-4">
            {/* Title Row */}
            <TaskTitleSection
              title={task.title}
              category={task.category}
              totalBidCount={totalBidCount}
              budget={task.budget}
              onShare={handleShare}
            />

            {/* Separator */}
            <div className="-mx-4 border-t border-border" />

            {/* Status Banner */}
            <TaskStatusBanner
              status={task.status}
              escrowStatus={escrowDetails?.status}
              timeAgo={task.timeAgo}
              bidCount={totalBidCount}
              isTaskOwner={isTaskOwner}
              isAssignedTasker={isAssignedTasker}
              autoApprovalTimer={autoApprovalTimer}
              hasPendingAmendment={!!pendingAmendment}
            />

            {/* Pricing Info */}
            <TaskPricingSection
              isUrgent={task.isUrgent}
              isRemote={task.isRemote}
              location={task.location}
              timeAgo={task.timeAgo}
            />
          </div>

          {/* Auto-approval timer for awaiting_review */}
          {autoApprovalTimer && (task.status === "awaiting_review" || task.status === "completion_requested") && isTaskOwner && (
            <>
              <div className="h-2 bg-background" />
              <div className="bg-warning/5 border-y border-warning/20 px-4 py-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-warning">
                    <Timer className="h-4 w-4" />
                    <span className="text-sm font-medium">Auto-approval in</span>
                  </div>
                  <span className="text-lg font-bold text-warning">{autoApprovalTimer}</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Review the work before auto-approval releases payment
                </p>
              </div>
            </>
          )}

          {/* Gray Divider */}
          <div className="h-2 bg-background" />

          {/* Description Section - Static White Card */}
          <TaskSection title="Description">
            <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">
              {task.description}
            </p>
          </TaskSection>

          {/* Requirements Section - Static White Card */}
          {task.requirements && task.requirements.length > 0 && (
            <>
              <div className="h-2 bg-background" />
              <TaskSection
                title="Requirements"
                icon={<CheckSquare className="h-5 w-5" />}
                badge={
                  <Badge variant="secondary" className="ml-2 text-xs">
                    {task.requirements.length}
                  </Badge>
                }
              >
                <ul className="space-y-2">
                  {task.requirements.map((req, index) => (
                    <li key={index} className="flex items-start gap-2 text-sm text-foreground">
                      <CheckSquare className="h-4 w-4 text-success mt-0.5 shrink-0" />
                      {req}
                    </li>
                  ))}
                </ul>
              </TaskSection>
            </>
          )}

          {/* Location Section - Static White Card */}
          {!task.isRemote && (
            <>
              <div className="h-2 bg-background" />
              <TaskSection
                title="Location"
                badge={
                  locationDistance !== null && (
                    <span className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">
                      <MapPin className="h-3 w-3" />
                      {locationDistance < 1 ? `${(locationDistance * 1000).toFixed(0)}m` : `${locationDistance.toFixed(1)}km`} away
                    </span>
                  )
                }
              >
                <TaskLocationCard 
                  location={task.location} 
                  mapUrl={task.mapUrl} 
                  onDistanceChange={setLocationDistance}
                />
              </TaskSection>
            </>
          )}

          {/* Gray Divider */}
          <div className="h-2 bg-background" />

          {/* Posted By Section - Static White Card */}
          <TaskSection title="Posted By">
            <TaskClientCard
              name={task.postedBy.name}
              avatarUrl={task.postedBy.avatar}
              onMessageClick={() => setIsMessageSheetOpen(true)}
              showMessageButton={!isTaskOwner && task.status !== "open"}
            />
          </TaskSection>

          {/* Bids Section - Only for task owner on open tasks */}
          {isTaskOwner && task.status === "open" && (
            <>
              <div className="h-2 bg-background" />
              <TaskSection
                title="Bids Received"
                icon={<Gavel className="h-5 w-5" />}
                badge={
                  <Badge className="ml-2 bg-primary/10 text-primary border-primary/20">
                    {totalBidCount}
                  </Badge>
                }
              >
                <TaskBidsPreview
                  bids={bids || []}
                  totalBidCount={totalBidCount}
                  onBidClick={(bidId) => navigate(`/bid/${bidId}?taskId=${task.id}`)}
                  onViewAllClick={() => setBidsExpanded(true)}
                />
              </TaskSection>
            </>
          )}

          {/* Accepted Bid Info - For assigned tasks */}
          {isTaskAssigned && acceptedBid && (
            <>
              <div className="h-2 bg-background" />
              <TaskSection
                title="Accepted Bid"
                icon={<CheckCircle className="h-5 w-5 text-success" />}
              >
                <div className="space-y-4">
                  {/* Tasker Profile - For clients */}
                  {isTaskOwner && acceptedBid?.profiles && (
                    <div className="flex items-center space-x-3 p-3 bg-success/5 border border-success/20 rounded-xl">
                      <Avatar className="w-12 h-12">
                        <AvatarImage src={acceptedBid.profiles.avatar_url || ''} />
                        <AvatarFallback>
                          {acceptedBid.profiles.first_name?.[0]}{acceptedBid.profiles.last_name?.[0]}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-base font-medium text-foreground">
                          {acceptedBid.profiles.first_name} {acceptedBid.profiles.last_name}
                        </p>
                        <div className="flex items-center text-xs text-muted-foreground">
                          <Star className="h-3 w-3 text-warning mr-1 fill-warning" />
                          <span>
                            {acceptedBid.profiles.rating ? `${Number(acceptedBid.profiles.rating).toFixed(1)} (${acceptedBid.profiles.total_reviews || 0} reviews)` : 'New Tasker'}
                          </span>
                        </div>
                      </div>
                      <Badge className="bg-success/10 text-success border-success/20">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Accepted
                      </Badge>
                    </div>
                  )}

                  {/* Amount and ETA */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 bg-success/5 border border-success/20 rounded-xl">
                      <p className="text-xs text-muted-foreground mb-1">Agreed Amount</p>
                      <p className="text-xl font-bold text-success">R{acceptedBid.amount}</p>
                    </div>
                    <div className="p-3 bg-primary/5 border border-primary/20 rounded-xl">
                      <p className="text-xs text-muted-foreground mb-1">Estimated Completion</p>
                      <p className="text-xl font-bold text-primary">
                        {acceptedBid.eta_days ? `${acceptedBid.eta_days} ${acceptedBid.eta_days === 1 ? 'day' : 'days'}` : 'Flexible'}
                      </p>
                    </div>
                  </div>
                  
                  {acceptedBid.message && (
                    <div className="p-3 bg-muted/30 rounded-xl">
                      <p className="text-xs text-muted-foreground mb-1">Tasker's Message</p>
                      <p className="text-sm text-foreground italic">"{acceptedBid.message}"</p>
                    </div>
                  )}

                  {isAssignedTasker && (
                    <div className="p-3 bg-primary/5 border border-primary/20 rounded-xl">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Platform fee ({platformFeePercent}%)</span>
                        <span className="text-muted-foreground">-R{platformFee.toFixed(2)}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm font-semibold mt-2 pt-2 border-t border-primary/20">
                        <span className="text-foreground">You'll earn</span>
                        <span className="text-success">R{taskerEarnings.toFixed(2)}</span>
                      </div>
                    </div>
                  )}
                </div>
              </TaskSection>
            </>
          )}

          {/* Completion Evidence - For awaiting review status */}
          {(task.status === "awaiting_review" || task.status === "completion_requested") && task.completion_evidence && task.completion_evidence.length > 0 && (
            <>
              <div className="h-2 bg-background" />
              <TaskSection title="Work Submitted" icon={<FileText className="h-5 w-5" />}>
                <div className="space-y-3">
                  {/* Completion Notes */}
                  {task.completion_evidence.some((e: any) => e.type === "notes" && e.content) && (
                    <div className="p-3 bg-muted/30 rounded-xl">
                      <p className="text-xs font-medium text-muted-foreground mb-1">Completion Notes</p>
                      {task.completion_evidence
                        .filter((e: any) => e.type === "notes" && e.content)
                        .map((evidence: any, idx: number) => (
                          <p key={idx} className="text-sm text-foreground">{evidence.content}</p>
                        ))}
                    </div>
                  )}

                  {/* Evidence Photos */}
                  {(() => {
                    const photos = task.completion_evidence!
                      .filter((e: any) => e.type === "file" && e.url)
                      .map((e: any) => e.url);
                    if (photos.length === 0) return null;
                    return (
                      <div>
                        <p className="text-xs font-medium text-muted-foreground mb-2">Attached Evidence</p>
                        <div className="grid grid-cols-2 gap-2">
                          {photos.slice(0, 4).map((photo: string, idx: number) => (
                            <div
                              key={idx}
                              className="aspect-square rounded-lg overflow-hidden cursor-pointer hover:opacity-80 transition-opacity"
                              onClick={() => {
                                setSelectedPhotoUrl(photo);
                                setIsPhotoGalleryOpen(true);
                              }}
                            >
                              <img src={photo} alt={`Evidence ${idx + 1}`} className="w-full h-full object-cover" />
                            </div>
                          ))}
                        </div>
                        {photos.length > 4 && (
                          <p className="text-xs text-muted-foreground mt-2">+{photos.length - 4} more</p>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </TaskSection>
            </>
          )}

          {/* Pending Amendment - For tasker */}
          {isAssignedTasker && task.status === "amendment_requested" && pendingAmendment && (
            <>
              <div className="h-2 bg-background" />
              <TaskSection title="Amendment Request" icon={<AlertCircle className="h-5 w-5 text-warning" />}>
                <div className="space-y-3">
                  <div className="p-3 bg-muted/30 rounded-xl">
                    <p className="text-xs font-medium text-muted-foreground mb-1">Reason Category</p>
                    <p className="text-sm text-foreground">
                      {pendingAmendment.reason_category.replace(/_/g, " ").replace(/\b\w/g, (l: string) => l.toUpperCase())}
                    </p>
                  </div>
                  <div className="p-3 bg-muted/30 rounded-xl">
                    <p className="text-xs font-medium text-muted-foreground mb-1">Issue Details</p>
                    <p className="text-sm text-foreground whitespace-pre-wrap">{pendingAmendment.reason_details}</p>
                  </div>
                  {pendingAmendment.proposed_changes && (
                    <div className="p-3 bg-muted/30 rounded-xl">
                      <p className="text-xs font-medium text-muted-foreground mb-1">Requested Changes</p>
                      <p className="text-sm text-foreground whitespace-pre-wrap">{pendingAmendment.proposed_changes}</p>
                    </div>
                  )}
                  {pendingAmendment.proposed_refund && acceptedBid && (
                    <div className="p-3 bg-warning/5 rounded-lg border border-warning/20">
                      <p className="text-xs font-medium text-muted-foreground mb-2">Payment Adjustment</p>
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Original Amount</span>
                          <span className="font-medium">R{acceptedBid.amount}</span>
                        </div>
                        <div className="flex justify-between text-warning">
                          <span>Proposed Refund</span>
                          <span>-R{pendingAmendment.proposed_refund}</span>
                        </div>
                        <Separator className="my-2" />
                        <div className="flex justify-between font-semibold">
                          <span>New Amount</span>
                          <span>R{(acceptedBid.amount - pendingAmendment.proposed_refund).toFixed(2)}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </TaskSection>
            </>
          )}

          {/* Dispute Info */}
          {task.status === "disputed" && taskDispute && (
            <>
              <div className="h-2 bg-background" />
              <TaskSection title="Dispute Details" icon={<AlertCircle className="h-5 w-5 text-destructive" />}>
                <div className="space-y-3">
                  <div className="p-3 bg-muted/30 rounded-xl">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">Status</span>
                      <Badge className={taskDispute.status === 'open' ? 'bg-destructive/10 text-destructive' : 'bg-success/10 text-success'}>
                        {taskDispute.status === 'open' ? 'Under Review' : 'Resolved'}
                      </Badge>
                    </div>
                  </div>
                  <div className="p-3 bg-muted/30 rounded-xl">
                    <p className="text-xs font-medium text-muted-foreground mb-1">Reason</p>
                    <p className="text-sm text-foreground whitespace-pre-wrap">{taskDispute.reason}</p>
                  </div>
                  {taskDispute.status === 'open' && (
                    <div className="p-3 bg-warning/5 rounded-lg border border-warning/20">
                      <div className="flex items-center gap-2 text-warning mb-1">
                        <Clock className="h-4 w-4" />
                        <span className="text-sm font-medium">Under Review</span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Our team is reviewing this dispute. Resolution typically takes 2-5 business days.
                      </p>
                    </div>
                  )}
                </div>
              </TaskSection>
            </>
          )}

          {/* Escrow Status - For disputed or cancelled tasks */}
          {(task.status === "disputed" || task.status === "cancelled_pending_refund") && escrowDetails && (
            <>
              <div className="h-2 bg-background" />
              <TaskSection title="Escrow Status" icon={<Shield className="h-5 w-5 text-primary" />}>
                <div className="p-3 bg-muted/30 rounded-xl">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Amount in Escrow</span>
                    <span className="text-lg font-bold">R{escrowDetails.amount}</span>
                  </div>
                  <div className="flex items-center text-xs text-muted-foreground">
                    <Shield className="h-3 w-3 mr-2 text-primary" />
                    <span>Funds will be allocated based on resolution</span>
                  </div>
                </div>
              </TaskSection>
            </>
          )}

          {/* Gray Divider at end */}
          <div className="h-2 bg-background" />

          {/* Become Tasker Invite */}
          {shouldShowBecomeTaskerInvite && (
            <div className="bg-card px-4 py-6">
              <BecomeTaskerInvite />
            </div>
          )}
        </main>

        {/* Sticky Bottom Bar - Height h-12 for primary buttons */}
        {bottomBarConfig && (
          <TaskStickyBottomBar {...bottomBarConfig} />
        )}

        {/* Modals */}
        <PhotoGalleryModal
          open={isPhotoGalleryOpen}
          onOpenChange={setIsPhotoGalleryOpen}
          photos={task.photos || []}
          taskTitle={task.title}
        />

        <CompletionEvidenceModal
          open={isEvidenceModalOpen}
          onOpenChange={setIsEvidenceModalOpen}
          taskId={task.id}
          onSubmit={handleRequestCompletion}
          isSubmitting={requestCompletion.isPending}
        />

        <DeclineCompletionModal
          open={isDeclineModalOpen}
          onOpenChange={setIsDeclineModalOpen}
          onAmendment={handleDeclineAmendment}
          onDispute={handleDeclineDispute}
          isSubmitting={createAmendment.isPending || createDispute.isPending}
        />

        {/* Amendment Response Sheet */}
        {pendingAmendment && (
          <AmendmentResponseSheet
            open={isAmendmentSheetOpen}
            onOpenChange={setIsAmendmentSheetOpen}
            response={selectedAmendmentId === pendingAmendment.id ? amendmentResponse : ""}
            onResponseChange={(value) => {
              setSelectedAmendmentId(pendingAmendment.id);
              setAmendmentResponse(value);
            }}
            onAccept={() => handleRespondToAmendment(pendingAmendment.id, true)}
            onDecline={() => handleRespondToAmendment(pendingAmendment.id, false)}
            isSubmitting={respondToAmendment.isPending}
          />
        )}

        {/* Cancel Task Dialog */}
        <Dialog open={isCancelDialogOpen} onOpenChange={setIsCancelDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Cancel Task</DialogTitle>
              <DialogDescription>
                Are you sure you want to cancel this task? This action cannot be undone and may result in cancellation fees.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <Textarea
                placeholder="Please provide a reason for cancellation..."
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="min-h-[100px]"
              />
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setIsCancelDialogOpen(false)} className="flex-1">
                  Keep Task
                </Button>
                <Button
                  onClick={handleCancelTask}
                  className="flex-1 bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  disabled={cancelTask.isPending}
                >
                  {cancelTask.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Cancelling...
                    </>
                  ) : (
                    "Confirm Cancellation"
                  )}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Dispute Dialog */}
        <Dialog open={isDisputeDialogOpen} onOpenChange={setIsDisputeDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Open Dispute</DialogTitle>
              <DialogDescription>
                Please describe the issue you're experiencing with this task.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <Textarea
                placeholder="Describe the issue..."
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value)}
                className="min-h-[100px]"
              />
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setIsDisputeDialogOpen(false)} className="flex-1">
                  Cancel
                </Button>
                <Button
                  onClick={handleDispute}
                  className="flex-1"
                  disabled={createDispute.isPending}
                >
                  {createDispute.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    "Submit Dispute"
                  )}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Bid Drawer - Full Page */}
        <Drawer open={isBidDialogOpen} onOpenChange={setIsBidDialogOpen}>
          <DrawerContent className="h-[100vh] h-[100dvh] max-h-[100vh] max-h-[100dvh]">
            <DrawerHeader className="px-6">
              <DrawerTitle>Submit Your Bid</DrawerTitle>
              <DrawerDescription>Provide your best offer for this task</DrawerDescription>
            </DrawerHeader>
            <BidSubmissionForm
              taskId={task.id}
              taskBudget={`R${task.budget}`}
              taskTitle={task.title}
              taskLocation={task.location}
              onSuccess={() => setIsBidDialogOpen(false)}
              onClose={() => setIsBidDialogOpen(false)}
              isMobile={isMobile}
            />
          </DrawerContent>
        </Drawer>

        {/* Bids Review Drawer/Dialog */}
        {isTaskOwner && (
          isMobile ? (
            <Drawer open={bidsExpanded} onOpenChange={setBidsExpanded}>
              <DrawerContent className="max-h-[90vh]">
                <DrawerHeader>
                  <DrawerTitle>Review Bids ({totalBidCount})</DrawerTitle>
                  <DrawerDescription>Select the best tasker for your job</DrawerDescription>
                </DrawerHeader>
                <ScrollArea className="h-[70vh] px-4">
                  <div className="space-y-3 pb-6">
                    {bids?.map((bid, index) => (
                      <div
                        key={bid.id}
                        onClick={() => navigate(`/bid/${bid.id}?taskId=${task.id}`)}
                        className={cn(
                          "rounded-lg p-4 border cursor-pointer transition-colors",
                          index === 0 && bid.status === "pending"
                            ? "bg-success/5 border-success/20 hover:bg-success/10"
                            : "bg-card border-border hover:bg-muted/50"
                        )}
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <Avatar className="h-12 w-12">
                              <AvatarImage src={bid.profiles?.avatar_url || ""} />
                              <AvatarFallback>
                                {bid.profiles?.first_name?.[0]}{bid.profiles?.last_name?.[0]}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-semibold text-foreground">
                                {bid.profiles?.first_name} {bid.profiles?.last_name}
                              </p>
                              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                                <Star className="h-3 w-3 text-warning fill-warning" />
                                <span>{bid.profiles?.rating ? Number(bid.profiles.rating).toFixed(1) : "New"}</span>
                                <span>•</span>
                                <span>{bid.profiles?.total_reviews || 0} reviews</span>
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className={cn("text-xl font-bold", index === 0 && bid.status === "pending" ? "text-success" : "text-foreground")}>
                              R{bid.amount}
                            </p>
                            {index === 0 && bid.status === "pending" && (
                              <p className="text-xs text-success font-medium">Best Value</p>
                            )}
                          </div>
                        </div>

                        {bid.message && (
                          <div className="mb-3 p-3 bg-muted/30 rounded-xl">
                            <p className="text-sm text-muted-foreground italic">"{bid.message}"</p>
                          </div>
                        )}

                        {bid.status === "pending" && (
                          <div className="flex gap-2">
                            <Button
                              className="flex-1 h-12"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAcceptBid(bid.id);
                              }}
                              disabled={processingBid}
                            >
                              Accept
                            </Button>
                            <Button
                              variant="outline"
                              className="h-12"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRejectBid(bid.id);
                              }}
                              disabled={processingBid}
                            >
                              Decline
                            </Button>
                          </div>
                        )}

                        {bid.status === "accepted" && (
                          <Badge className="bg-success/10 text-success border-success/20">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Accepted
                          </Badge>
                        )}

                        {bid.status === "rejected" && (
                          <Badge variant="secondary">Declined</Badge>
                        )}
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </DrawerContent>
            </Drawer>
          ) : (
            <Dialog open={bidsExpanded} onOpenChange={setBidsExpanded}>
              <DialogContent className="max-w-2xl max-h-[80vh]">
                <DialogHeader>
                  <DialogTitle>Review Bids ({totalBidCount})</DialogTitle>
                  <DialogDescription>Select the best tasker for your job</DialogDescription>
                </DialogHeader>
                <ScrollArea className="max-h-[60vh]">
                  <div className="space-y-3 pr-4">
                    {bids?.map((bid, index) => (
                      <div
                        key={bid.id}
                        onClick={() => navigate(`/bid/${bid.id}?taskId=${task.id}`)}
                        className={cn(
                          "rounded-lg p-4 border cursor-pointer transition-colors",
                          index === 0 && bid.status === "pending"
                            ? "bg-success/5 border-success/20"
                            : "bg-card border-border"
                        )}
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <Avatar className="h-12 w-12">
                              <AvatarImage src={bid.profiles?.avatar_url || ""} />
                              <AvatarFallback>
                                {bid.profiles?.first_name?.[0]}{bid.profiles?.last_name?.[0]}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-semibold text-foreground">
                                {bid.profiles?.first_name} {bid.profiles?.last_name}
                              </p>
                              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                                <Star className="h-3 w-3 text-warning fill-warning" />
                                <span>{bid.profiles?.rating ? Number(bid.profiles.rating).toFixed(1) : "New"}</span>
                                <span>•</span>
                                <span>{bid.profiles?.total_reviews || 0} reviews</span>
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className={cn("text-xl font-bold", index === 0 && bid.status === "pending" ? "text-success" : "text-foreground")}>
                              R{bid.amount}
                            </p>
                            {index === 0 && bid.status === "pending" && (
                              <p className="text-xs text-success font-medium">Best Value</p>
                            )}
                          </div>
                        </div>

                        {bid.message && (
                          <div className="mb-3 p-3 bg-muted/30 rounded-xl">
                            <p className="text-sm text-muted-foreground italic">"{bid.message}"</p>
                          </div>
                        )}

                        {bid.status === "pending" && (
                          <div className="flex gap-2">
                            <Button
                              className="flex-1 h-12"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAcceptBid(bid.id);
                              }}
                              disabled={processingBid}
                            >
                              Accept Bid
                            </Button>
                            <Button
                              variant="outline"
                              className="h-12"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRejectBid(bid.id);
                              }}
                              disabled={processingBid}
                            >
                              Decline
                            </Button>
                          </div>
                        )}

                        {bid.status === "accepted" && (
                          <Badge className="bg-success/10 text-success border-success/20">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Accepted
                          </Badge>
                        )}

                        {bid.status === "rejected" && (
                          <Badge variant="secondary">Declined</Badge>
                        )}
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </DialogContent>
            </Dialog>
          )
        )}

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
    </>
  );
};
