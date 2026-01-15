import { useState, useEffect } from "react";
import { format, formatDistanceToNow } from "date-fns";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, FileText, MapPin, CheckSquare, User, Gavel, MessageCircle, CreditCard, CheckCircle, AlertCircle, Shield, Clock, X, Timer, Star, Loader2, Calendar, DollarSign, RefreshCw, Wallet } from "lucide-react";
import { getIssueTypeConfig, type IssueTypeConfig } from "@/lib/issueTypes";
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
import { BidsReviewSheet } from "./BidsReviewSheet";
import { TaskTimingSection } from "./TaskTimingSection";
import { TaskBudgetDisplay } from "./TaskBudgetDisplay";
import { TaskLifecycleTimeline } from "./TaskLifecycleTimeline";
import { SimilarTasksSection } from "./SimilarTasksSection";
import { EscalationResolutionCard } from "./EscalationResolutionCard";
import { TaskLocationCard } from "@/components/task-details/TaskLocationCard";
import { TaskMessageThread } from "@/components/TaskMessageThread";
import { BidSubmissionForm } from "@/components/BidSubmissionForm";
import { BecomeTaskerInvite } from "@/components/BecomeTaskerInvite";
import { FullscreenPhotoGallery } from "@/components/FullscreenPhotoGallery";
import { CompletionEvidenceModal } from "@/components/CompletionEvidenceModal";
import { RaiseIssueModal } from "@/components/RaiseIssueModal";
import { IssueResponseSheet } from "@/components/IssueResponseSheet";
import { EscalationConfirmModal } from "@/components/EscalationConfirmModal";
import { useEscalateIssue } from "@/hooks/useEscalation";
import { useBids, useUpdateBidStatus } from "@/hooks/useBids";
import { useEscrow, useSyncEscrowStatus } from "@/hooks/useEscrow";
import { useCompleteTask } from "@/hooks/useCompleteTask";
import { useRequestCompletion } from "@/hooks/useRequestCompletion";
import { useDispute } from "@/hooks/useDispute";
import { useDisputes } from "@/hooks/useDisputes";
import { useCancelTask } from "@/hooks/useCancelTask";
import { useCreateAmendment, useAmendments, useRespondToAmendment } from "@/hooks/useAmendment";
import { useStartTask } from "@/hooks/useStartTask";
import { useTradeSafe90DayEarnings } from "@/hooks/useTradeSafe90DayEarnings";
import { useTaskerMetricsForTier } from "@/hooks/useTaskerMetricsForTier";
import { useTaskStatusHistory } from "@/hooks/useTaskStatusHistory";
import { useServiceCategories } from "@/hooks/useServiceCategories";
import { useProfileCompletion } from "@/hooks/useProfileCompletion";
import { getEffectivePlatformFeePercent, type TierRequirements } from "@/lib/tierUtils";
import { useAuth } from "@/contexts/AuthContext";
import { useIsMobile } from "@/hooks/use-mobile";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { differenceInMilliseconds } from "date-fns";
interface TaskDetailsRevampedProps {
  task: {
    id: string;
    title: string;
    description: string;
    budget: string;
    originalBudget?: string;
    acceptedBidAmount?: number | null;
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
      rating?: number | null;
      reviewCount?: number;
      location?: string | null;
      memberSince?: string | null;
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
    // Timing fields
    dateOption?: string | null;
    specificDate?: string | null;
    hasPreferredTime?: boolean | null;
    preferredTime?: string | null;
    // Budget details
    budgetType?: string | null;
    rawBudget?: number;
    minBudget?: number | null;
    maxBudget?: number | null;
    hourlyRate?: number | null;
    estimatedHours?: number | null;
    createdAt?: string;
  };
  onBack?: () => void;
}
export const TaskDetailsRevamped = ({
  task,
  onBack
}: TaskDetailsRevampedProps) => {
  const {
    user
  } = useAuth();
  const navigate = useNavigate();
  const isMobile = useIsMobile();

  // State
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isTaskOwner, setIsTaskOwner] = useState(false);
  const [isTasker, setIsTasker] = useState(false);
  const [isAssignedTasker, setIsAssignedTasker] = useState(false);
  const [hasInitializedUserContext, setHasInitializedUserContext] = useState(false);
  const [hasFetchedBidCount, setHasFetchedBidCount] = useState(false);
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
  const [completeTaskStage, setCompleteTaskStage] = useState<'idle' | 'completing' | 'releasing' | 'done'>('idle');

  // Modals
  const [isPhotoGalleryOpen, setIsPhotoGalleryOpen] = useState(false);
  const [photoGalleryInitialIndex, setPhotoGalleryInitialIndex] = useState(0);
  const [photoGalleryInitialView, setPhotoGalleryInitialView] = useState<"fullscreen" | "grid">("fullscreen");
  const [photoGalleryPhotos, setPhotoGalleryPhotos] = useState<string[]>([]);
  const [isBidDialogOpen, setIsBidDialogOpen] = useState(false);
  const [bidsExpanded, setBidsExpanded] = useState(false);
  const [isMessageSheetOpen, setIsMessageSheetOpen] = useState(false);
  const [isEvidenceModalOpen, setIsEvidenceModalOpen] = useState(false);
  const [isRaiseIssueModalOpen, setIsRaiseIssueModalOpen] = useState(false);
  const [isEscalationModalOpen, setIsEscalationModalOpen] = useState(false);
  const [locationDistance, setLocationDistance] = useState<number | null>(null);
  const [bidSubmissionLoading, setBidSubmissionLoading] = useState({
    isLoading: false,
    message: ''
  });
  const [completionLoading, setCompletionLoading] = useState({
    isLoading: false,
    message: ''
  });
  const [amendmentLoading, setAmendmentLoading] = useState({
    isLoading: false,
    message: ''
  });

  // Hooks - useServiceCategories populates the DB image cache for category images
  useServiceCategories();
  const {
    data: bids,
    isLoading: bidsLoading
  } = useBids(task.id, true);
  const {
    escrow: escrowDetails
  } = useEscrow(task.id);
  
  // Auto-sync escrow status when pending_deposit (in case webhook is delayed)
  useSyncEscrowStatus(task.id, escrowDetails?.status);
  const {
    data: amendments
  } = useAmendments(task.id);
  const {
    data: disputes
  } = useDisputes();
  const {
    data: statusHistory
  } = useTaskStatusHistory(task.id);
  const { completion: profileCompletion } = useProfileCompletion(user?.id);
  const updateBidStatus = useUpdateBidStatus();
  const completeTask = useCompleteTask();
  const requestCompletion = useRequestCompletion();
  const createDispute = useDispute();
  const createAmendment = useCreateAmendment({
    onStatusChange: (message) => setAmendmentLoading({ isLoading: true, message }),
  });
  const respondToAmendment = useRespondToAmendment({
    onStatusChange: (message) => setAmendmentLoading({ isLoading: true, message }),
  });
  const cancelTask = useCancelTask();
  const escalateIssue = useEscalateIssue();
  const {
    loadingStage,
    mutation: startTask
  } = useStartTask();
  // Note: platformFeePercent will be calculated dynamically based on tasker's tier after acceptedBid is known

  // Timer display for awaiting_review (24-hour auto-approval window)
  useEffect(() => {
    if (task.status !== "awaiting_review" && task.status !== "completion_requested" || !isTaskOwner) {
      setAutoApprovalTimer("");
      return;
    }

    // Check if there's a pending amendment - if so, stop the timer
    const hasPendingAmendment = amendments?.some(a => a.status === "pending");
    if (hasPendingAmendment) {
      setAutoApprovalTimer("");
      return;
    }
    
    // Determine the start time for the countdown:
    // - If escalation was resolved, use marketplace_decided_at
    // - Otherwise use completion_requested_at
    const resolvedEscalation = amendments?.find(a => a.status === "resolved" && a.marketplace_decided_at);
    const countdownStartTime = resolvedEscalation?.marketplace_decided_at || task.completion_requested_at;
    if (!countdownStartTime) return;
    const updateTimer = () => {
      const startTime = new Date(countdownStartTime);
      const deadline = new Date(startTime.getTime() + 24 * 60 * 60 * 1000); // 24 hours from start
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
    let cancelled = false;

    const initializeUser = async () => {
      if (!user) {
        if (!cancelled) setHasInitializedUserContext(true);
        return;
      }

      setCurrentUserId(user.id);
      setIsTaskOwner(user.id === task.client_id);

      try {
        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("user_id", user.id)
          .single();

        if (cancelled) return;

        setIsTasker(profile?.role === "tasker" || profile?.role === "admin");

        const acceptedBid = bids?.find((bid) => bid.status === "accepted");
        setIsAssignedTasker(!!acceptedBid && acceptedBid.tasker_id === user.id);
      } finally {
        if (!cancelled) setHasInitializedUserContext(true);
      }
    };

    const fetchBidCount = async () => {
      try {
        const { data, error } = await supabase.rpc("get_task_bid_count", {
          task_uuid: task.id,
        });
        if (!error && data !== null) {
          setTotalBidCount(data);
        }
      } finally {
        if (!cancelled) setHasFetchedBidCount(true);
      }
    };

    initializeUser();
    fetchBidCount();

    return () => {
      cancelled = true;
    };
  }, [task.client_id, task.id, task.status, bids, user]);
  const resolvedUserId = currentUserId ?? user?.id ?? null;
  const resolvedIsTaskOwner = (resolvedUserId !== null && resolvedUserId === task.client_id) || isTaskOwner;

  const userBid = resolvedUserId ? bids?.find((bid) => bid.tasker_id === resolvedUserId) : undefined;
  const acceptedBid = bids?.find(bid => bid.status === "accepted");
  const isTaskAssigned = !!acceptedBid;
  const isProfileComplete = profileCompletion?.isComplete ?? false;
  const canBid = !bidsLoading && resolvedUserId && !resolvedIsTaskOwner && !userBid && task.status === "open" && isTasker && isProfileComplete;
  const canBidButProfileIncomplete = !bidsLoading && resolvedUserId && !resolvedIsTaskOwner && !userBid && task.status === "open" && isTasker && !isProfileComplete;
  const shouldShowBecomeTaskerInvite = !bidsLoading && resolvedUserId && !resolvedIsTaskOwner && !userBid && task.status === "open" && !isTasker;
  const pendingAmendment = amendments?.find(a => a.status === "pending");
  const declinedAmendment = amendments?.find(a => a.status === "declined" || a.status === "amendment_rejected");
  const activeEscalation = amendments?.find(a => a.escalated_at && !a.marketplace_decision) || null;
  const resolvedAmendment = amendments?.find(a => a.status === "resolved" && a.marketplace_decision) || null;
  
  // Compute status updated time from the most recent status history entry
  const statusUpdatedAt = statusHistory && statusHistory.length > 0
    ? formatDistanceToNow(new Date(statusHistory[statusHistory.length - 1].changed_at), { addSuffix: true }).replace('about ', '')
    : null;
  // Check if the resolution is binding (discount or extension approved)
  // Rework resolutions are NOT binding - client can raise new issues on the rework result
  // Binding resolutions include:
  // 1. Marketplace/escalation decided discount or extend_inspection
  // 2. Tasker directly accepted an issue with discount (proposed_refund > 0) or extension (proposed_days_to_inspect > 0)
  const taskerAcceptedWithDiscountOrExtension = amendments?.find(
    a => (a.status === "accepted" || a.status === "amendment_approved") && 
         ((a.proposed_refund && a.proposed_refund > 0) || (a.proposed_days_to_inspect && a.proposed_days_to_inspect > 0))
  );
  const hasBindingResolution = !!(
    (resolvedAmendment && resolvedAmendment.marketplace_decision && 
      (resolvedAmendment.marketplace_decision.toLowerCase().includes('discount') || 
       resolvedAmendment.marketplace_decision.toLowerCase().includes('extend'))) ||
    taskerAcceptedWithDiscountOrExtension
  );
  
  // Get approved discount amount from:
  // 1. Marketplace/escalation decision with discount (marketplace_decision contains 'discount')
  // 2. Tasker directly accepting an issue with proposed_refund (status: accepted or amendment_approved)
  const approvedDiscount = amendments?.find(
    a => (a.proposed_refund && a.proposed_refund > 0) && 
         (
           // Marketplace decided discount (check if decision text contains 'discount')
           (a.status === "resolved" && a.marketplace_decision?.toLowerCase().includes('discount')) ||
           // Tasker directly accepted issue with discount
           (a.status === "accepted" || a.status === "amendment_approved")
         )
  )?.proposed_refund || 0;
  const taskDispute = disputes?.find(d => d.context_type === 'task' && d.context_id === task.id);

  // Fallback query to fetch tasker profile if acceptedBid.profiles is missing
  const {
    data: fallbackTaskerProfile
  } = useQuery({
    queryKey: ['tasker-profile-fallback', acceptedBid?.tasker_id],
    queryFn: async () => {
      if (!acceptedBid?.tasker_id) return null;
      const {
        data,
        error
      } = await supabase.from('profiles').select('first_name, last_name, avatar_url, rating, total_reviews, kyc_status').eq('user_id', acceptedBid.tasker_id).single();
      if (error) throw error;
      return data;
    },
    enabled: !!acceptedBid?.tasker_id && !acceptedBid?.profiles?.first_name,
    staleTime: 5 * 60 * 1000
  });

  // Use profiles from acceptedBid if available, otherwise use fallback
  const taskerProfile = acceptedBid?.profiles?.first_name ? acceptedBid.profiles : fallbackTaskerProfile;

  // Fetch tasker's 90-day earnings and metrics for tier-based fee calculation (used before acceptance)
  const {
    data: tasker90DayEarnings = 0
  } = useTradeSafe90DayEarnings(acceptedBid?.tasker_id);
  const {
    data: taskerMetrics
  } = useTaskerMetricsForTier(acceptedBid?.tasker_id);

  // Build requirements for effective tier calculation (fallback for pre-acceptance or legacy escrows)
  const taskerRequirements: TierRequirements = {
    earnings90Days: tasker90DayEarnings,
    completionRate: taskerMetrics?.completionRate ?? 100,
    rating: taskerMetrics?.rating ?? 5.0,
    strikes: taskerMetrics?.strikes ?? 0
  };

  // Calculate platform fee: use stored fee from escrow if available (post-acceptance), otherwise calculate from tier
  const calculatedFeePercent = getEffectivePlatformFeePercent(taskerRequirements);
  const storedFeePercent = escrowDetails?.platform_fee_percent;
  // After bid acceptance, use stored fee; before acceptance or for legacy escrows without stored fee, use calculated
  const platformFeePercent = storedFeePercent != null ? storedFeePercent : calculatedFeePercent;

  // Calculate earnings for tasker (subtract any approved discount)
  const baseAmount = acceptedBid ? acceptedBid.amount - approvedDiscount : 0;
  const taskerEarnings = baseAmount * (1 - platformFeePercent / 100);
  const platformFee = baseAmount * (platformFeePercent / 100);

  // Handlers
  const handleAcceptBid = async (bidId: string) => {
    setLoadingMessage("Accepting bid...");
    setProcessingBid(true);
    try {
      const result = await updateBidStatus.mutateAsync({
        bidId,
        status: "accepted",
        platformFeePercent
      });
      if ((result as any)?.data?.tradeSafeId) {
        setLoadingMessage("Preparing checkout...");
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
      await updateBidStatus.mutateAsync({
        bidId,
        status: "rejected"
      });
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
  const handleRequestCompletion = (evidence: any[]) => {
    // Don't await - let mutation run in background while we navigate
    requestCompletion.mutateAsync({
      taskId: task.id,
      evidence
    }).then(() => {
      setCompletionLoading({
        isLoading: false,
        message: ''
      });
    }).catch(() => {
      setCompletionLoading({
        isLoading: false,
        message: ''
      });
    });
  };
  const handleCompleteTask = async () => {
    try {
      setCompleteTaskStage('completing');
      // Brief delay then show releasing stage
      setTimeout(() => setCompleteTaskStage('releasing'), 800);
      await completeTask.mutateAsync(task.id);
      setCompleteTaskStage('done');
      // Brief pause to show success before navigation
      await new Promise(resolve => setTimeout(resolve, 1000));
    } catch (error) {
      // Error handled in hook
    } finally {
      setCompleteTaskStage('idle');
    }
  };
  const handleRaiseIssue = async (data: any) => {
    setIsRaiseIssueModalOpen(false);
    setAmendmentLoading({
      isLoading: true,
      message: 'Submitting issue...'
    });
    try {
      await createAmendment.mutateAsync({
        ...data,
        taskId: task.id
      });
      setAmendmentLoading({
        isLoading: true,
        message: 'Issue submitted! Redirecting...'
      });
      // Brief delay to show success message before navigation
      await new Promise(resolve => setTimeout(resolve, 600));
      navigate('/my-tasks?tab=amendments');
    } catch (error) {
      // Error handled in hook with toast
    } finally {
      setAmendmentLoading({
        isLoading: false,
        message: ''
      });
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
      setIsRaiseIssueModalOpen(false);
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
    setIsAmendmentSheetOpen(false);
    try {
      await respondToAmendment.mutateAsync({
        amendmentId,
        taskId: task.id,
        accepted,
        response: amendmentResponse
      });
      setAmendmentResponse("");
      setSelectedAmendmentId(null);
      // Brief delay to show success message before navigation
      await new Promise(resolve => setTimeout(resolve, 600));
      navigate('/my-tasks?tab=amendments');
    } catch (error) {
      // Error handled in hook
    } finally {
      setAmendmentLoading({
        isLoading: false,
        message: ''
      });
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
      const {
        data,
        error
      } = await supabase.functions.invoke("get-checkout-link", {
        body: {
          tradeSafeId: escrowDetails.provider_ref
        }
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
        url: window.location.href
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
    // Tasker viewing open task - can bid (profile complete)
    if (task.status === "open" && !isTaskOwner && isTasker && canBid) {
      return {
        budget: task.budget,
        budgetLabel: "Budget",
        primaryAction: {
          label: "Submit Offer",
          icon: <Gavel className="h-5 w-5" />,
          onClick: () => setIsBidDialogOpen(true)
        },
        helperMessage: "Secure escrow • Get paid when work is approved",
      };
    }

    // Tasker with incomplete profile - show disabled button
    if (task.status === "open" && !isTaskOwner && isTasker && canBidButProfileIncomplete) {
      return {
        budget: task.budget,
        budgetLabel: "Budget",
        primaryAction: {
          label: "Submit Offer",
          icon: <Gavel className="h-5 w-5" />,
          onClick: () => {},
          disabled: true,
        },
        profileIncomplete: true,
        helperMessage: "Complete your profile to start earning",
      };
    }

    // Tasker with pending bid
    if (task.status === "open" && !isTaskOwner && userBid) {
      return {
        budget: `R${userBid.amount}`,
        budgetLabel: "Your Offer",
        primaryAction: {
          label: "Offer Submitted",
          icon: <CheckCircle className="h-5 w-5" />,
          onClick: () => {},
          disabled: true,
          variant: "success" as const
        },
        helperMessage: "Offer pending • Client will review shortly",
      };
    }

    // Client viewing open task
    if (task.status === "open" && isTaskOwner) {
      return {
        budget: task.budget,
        budgetLabel: "Budget",
        primaryAction: {
          label: `Review Offers (${totalBidCount})`,
          icon: <Gavel className="h-5 w-5" />,
          onClick: () => setBidsExpanded(true),
          disabled: totalBidCount === 0
        },
        helperMessage: "Compare offers • Choose the best fit for your task",
      };
    }

    // ----- ASSIGNED STATUS - AWAITING PAYMENT -----
    // Client - Assigned, awaiting payment (escrow pending)
    if (isTaskOwner && task.status === "assigned" && escrowDetails?.status === "pending_deposit") {
      const amountDue = escrowDetails?.amount || acceptedBid?.amount || 0;
      return {
        budget: `R${amountDue}`,
        budgetLabel: "Amount Due",
        primaryAction: {
          label: `Pay Now R${amountDue}`,
          icon: <CreditCard className="h-5 w-5" />,
          onClick: handlePayNow,
          loading: processingBid,
          variant: "success" as const
        },
        helperMessage: "Secure escrow • Funds protected until completion",
      };
    }

    // Tasker - Assigned, awaiting client payment
    if (isAssignedTasker && task.status === "assigned" && escrowDetails?.status === "pending_deposit") {
      return {
        budget: `R${taskerEarnings.toFixed(0)}`,
        budgetLabel: "You'll earn",
        primaryAction: {
          label: "Awaiting Payment",
          icon: <Timer className="h-5 w-5" />,
          onClick: () => {},
          disabled: true,
          variant: "warning" as const
        },
        helperMessage: "Client payment in progress • You'll be notified",
      };
    }

    // ----- FUNDED / READY TO START -----
    // Tasker - Ready to start (funded, assigned_funded, or assigned with escrow_funded)
    if (isAssignedTasker && (task.status === "funded" || task.status === "assigned_funded" || (task.status === "assigned" && escrowDetails?.status === "escrow_funded"))) {
      return {
        budget: `R${taskerEarnings.toFixed(0)}`,
        budgetLabel: "You'll earn",
        primaryAction: {
          label: "Start Task",
          icon: <CheckCircle className="h-5 w-5" />,
          onClick: handleStartTask,
          loading: loadingStage !== "idle",
          variant: "success" as const
        },
        helperMessage: "Payment secured • Ready to begin work",
      };
    }

    // Client - Funded/Ready to Start (payment secured, waiting for tasker to start)
    if (isTaskOwner && (task.status === "funded" || task.status === "assigned_funded" || (task.status === "assigned" && escrowDetails?.status === "escrow_funded"))) {
      return {
        budget: task.budget,
        budgetLabel: "In Escrow",
        primaryAction: {
          label: "Cancel Task",
          icon: <X className="h-4 w-4" />,
          onClick: () => setIsCancelDialogOpen(true),
          variant: "destructive" as const
        },
        helperMessage: "Cancellation may incur fees • Funds will be refunded",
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
          variant: "success" as const
        },
        helperMessage: "Submit evidence • Client will review your work",
      };
    }

    // Client - In progress (waiting for tasker to complete)
    if (isTaskOwner && task.status === "in_progress") {
      return {
        budget: task.budget,
        budgetLabel: "In Escrow",
        primaryAction: {
          label: "Awaiting Completion",
          icon: <Timer className="h-5 w-5" />,
          onClick: () => {},
          disabled: true,
          variant: "warning" as const
        },
        helperMessage: "Funds secured in escrow • Tasker is working",
      };
    }

    // ----- AWAITING REVIEW / COMPLETION REQUESTED -----
    // Check for declined amendment - client should see 3 options
    const latestDeclinedAmendment = amendments?.find(a => 
      a.status === 'declined' || a.status === 'amendment_rejected'
    );

    // Client - Awaiting review WITH declined amendment (3 options: Accept, Revise, Escalate)
    // After escalation resolved - only show Accept & Release (no issue buttons since resolution is binding)
    if (isTaskOwner && (task.status === "awaiting_review" || task.status === "completion_requested") && hasBindingResolution) {
      return {
        budget: task.budget,
        budgetLabel: "Task Amount",
        primaryAction: {
          label: "Accept & Release",
          icon: <CheckCircle className="h-5 w-5" />,
          onClick: handleCompleteTask,
          loading: completeTask.isPending,
          variant: "success" as const
        },
        helperMessage: "Release payment • Resolution was binding",
      };
    }

    if (isTaskOwner && (task.status === "awaiting_review" || task.status === "completion_requested") && latestDeclinedAmendment) {
      return {
        budget: task.budget,
        budgetLabel: "Task Amount",
        primaryAction: {
          label: "Accept & Release",
          icon: <CheckCircle className="h-5 w-5" />,
          onClick: handleCompleteTask,
          loading: completeTask.isPending,
          variant: "success" as const
        },
        secondaryAction: {
          icon: null,
          label: "Revise Issue",
          onClick: () => setIsRaiseIssueModalOpen(true),
          variant: "destructive" as const
        },
        tertiaryAction: {
          icon: null,
          label: "Escalate Issue",
          onClick: () => setIsEscalationModalOpen(true),
        },
        helperMessage: "Review work • Resolve any remaining issues",
      };
    }

    // Client - Awaiting review (can approve or decline)
    if (isTaskOwner && (task.status === "awaiting_review" || task.status === "completion_requested")) {
      return {
        budget: task.budget,
        budgetLabel: "Task Amount",
        primaryAction: {
          label: "Accept & Release",
          icon: <CheckCircle className="h-5 w-5" />,
          onClick: handleCompleteTask,
          loading: completeTask.isPending,
          variant: "success" as const
        },
        secondaryAction: {
          icon: <AlertCircle className="h-5 w-5" />,
          label: "Raise Issue",
          onClick: () => setIsRaiseIssueModalOpen(true),
          variant: "destructive" as const
        },
        helperMessage: "Review completion • Release payment if satisfied",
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
          variant: "warning" as const
        },
        helperMessage: "Pending approval • Payment released upon acceptance",
      };
    }

    // ----- ISSUE RAISED -----
    // Tasker - Issue raised (needs to respond)
    if (isAssignedTasker && task.status === "issue_raised" && pendingAmendment) {
      const clientFirstName = task.postedBy?.name?.split(" ")[0] || "Client";
      return {
        budget: `R${taskerEarnings.toFixed(0)}`,
        budgetLabel: "Your Earnings",
        primaryAction: {
          label: "Respond to Issue",
          icon: <AlertCircle className="h-5 w-5" />,
          onClick: () => {
            setSelectedAmendmentId(pendingAmendment.id);
            setIsAmendmentSheetOpen(true);
          },
          variant: "success" as const
        },
        helperMessage: "Address client concerns • Resolve to proceed",
      };
    }

    // Client - Issue raised (waiting for tasker response)
    if (isTaskOwner && task.status === "issue_raised") {
      return {
        budget: task.budget,
        budgetLabel: "Task Amount",
        primaryAction: {
          label: "Awaiting Tasker Response",
          icon: <Timer className="h-5 w-5" />,
          onClick: () => {},
          disabled: true,
          variant: "warning" as const
        },
        helperMessage: "Tasker is addressing your concerns",
      };
    }

    // ----- AMENDMENT APPROVED -----
    // Tasker - Amendment approved (can resubmit completion)
    if (isAssignedTasker && task.status === "amendment_approved") {
      return {
        budget: `R${taskerEarnings.toFixed(0)}`,
        budgetLabel: "You'll earn",
        primaryAction: {
          label: "Resubmit Completion",
          icon: <CheckCircle className="h-5 w-5" />,
          onClick: () => setIsEvidenceModalOpen(true),
          variant: "success" as const
        },
        helperMessage: "Submit updated work • Client will review again",
      };
    }

    // Client - Amendment approved (waiting for tasker to resubmit)
    if (isTaskOwner && task.status === "amendment_approved") {
      return {
        budget: task.budget,
        budgetLabel: "Task Amount",
        primaryAction: {
          label: "Awaiting Resubmission",
          icon: <Timer className="h-5 w-5" />,
          onClick: () => {},
          disabled: true,
          variant: "warning" as const
        },
        helperMessage: "Tasker is making requested changes",
      };
    }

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
          icon: <MessageCircle className="h-5 w-5" />,
          onClick: () => navigate('/profile?tab=support')
        },
        helperMessage: "Our team will help resolve this dispute",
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
  const expectsBottomBar = task.status !== "completed" && task.status !== "cancelled" && task.status !== "cancelled_pending_refund";
  const showBottomBarSkeleton = expectsBottomBar && !bottomBarConfig && (!hasInitializedUserContext || !hasFetchedBidCount);
  // Get loading overlay message
  const getLoadingMessage = () => {
    if (processingBid) return loadingMessage;
    if (loadingStage !== "idle") return startTaskMessage;
    // Staged messages for complete task flow
    if (completeTaskStage === 'completing') return "Completing task...";
    if (completeTaskStage === 'releasing') return "Releasing funds...";
    if (completeTaskStage === 'done') return "Payment released! 🎉";
    if (requestCompletion.isPending) return "Submitting completion...";
    if (createDispute.isPending) return "Opening dispute...";
    if (cancelTask.isPending) return "Cancelling task...";
    if (createAmendment.isPending) return "Submitting request...";
    if (respondToAmendment.isPending) return "Responding to amendment...";
    if (updateBidStatus.isPending) return "Processing bid...";
    return "Processing...";
  };
  const isLoading = processingBid || loadingStage !== "idle" || completeTaskStage !== 'idle' || requestCompletion.isPending || cancelTask.isPending || respondToAmendment.isPending || createAmendment.isPending || createDispute.isPending || updateBidStatus.isPending;
  return <>
      <LoadingOverlay isOpen={isLoading} message={getLoadingMessage()} />
      
      <div className="min-h-screen bg-background pb-32 lg:pb-8">
        {/* Mobile Header */}
        {onBack && <div className="lg:hidden bg-primary fixed top-0 left-0 right-0 z-50">
            <div className="flex items-center gap-3 px-2 py-2">
              <Button variant="ghost" size="icon" onClick={onBack} className="h-9 w-9 text-primary-foreground hover:bg-primary/80">
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <h1 className="text-base font-semibold text-primary-foreground truncate flex-1">
                Task Details
              </h1>
              <Button variant="ghost" size="icon" onClick={() => setIsMessageSheetOpen(true)} className="h-9 w-9 text-primary-foreground hover:bg-primary/80">
                <MessageCircle className="h-5 w-5" />
              </Button>
            </div>
          </div>}

        {/* Desktop Header */}
        {onBack && <div className="hidden lg:block px-6 xl:px-12 pt-6">
            <Button variant="outline" size="sm" onClick={onBack} className="-ml-2 bg-background/50 border-border/30 hover:bg-background">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to tasks
            </Button>
          </div>}

        {/* Desktop Layout: Two Columns */}
        <div className="lg:px-6 xl:px-12 lg:pt-4">
          <div className="lg:flex lg:gap-8">
            {/* Main Content Column */}
            <main className={cn("lg:flex-1 lg:min-w-0", onBack && "mt-[36px] lg:mt-0")}>
              {/* Photo Carousel - Full Width, attached to header */}
              <div className="lg:rounded-2xl lg:overflow-hidden lg:border lg:border-border">
                <TaskPhotoCarousel photos={task.photos || []} categorySlug={task.categorySlug} onPhotoClick={() => {
                setPhotoGalleryPhotos(task.photos || []);
                setPhotoGalleryInitialIndex(0);
                setPhotoGalleryInitialView("fullscreen");
                setIsPhotoGalleryOpen(true);
              }} onOpenFullscreen={index => {
                setPhotoGalleryPhotos(task.photos || []);
                setPhotoGalleryInitialIndex(index);
                setPhotoGalleryInitialView("fullscreen");
                setIsPhotoGalleryOpen(true);
              }} onOpenGrid={() => {
                setPhotoGalleryPhotos(task.photos || []);
                setPhotoGalleryInitialIndex(0);
                setPhotoGalleryInitialView("grid");
                setIsPhotoGalleryOpen(true);
              }} />
              </div>

              {/* Mobile: Title, Status & Pricing Section */}
              <div className="lg:hidden">
                {/* Separator between carousel and card */}
                <div className="border-t border-border" />

                {/* Combined Title, Status & Pricing Section */}
                <div className="bg-white dark:bg-card px-4 py-4 space-y-4">
                  {/* Title Row */}
                  <TaskTitleSection taskId={task.id} title={task.title} category={task.category} totalBidCount={totalBidCount} budget={task.budget} originalBudget={task.originalBudget} acceptedBidAmount={task.acceptedBidAmount} onShare={handleShare} />

                  {/* Separator */}
                  <div className="-mx-4 border-t border-border" />

                  {/* Status Banner */}
                  <TaskStatusBanner status={task.status} escrowStatus={escrowDetails?.status} timeAgo={task.timeAgo} bidCount={totalBidCount} isTaskOwner={isTaskOwner} isAssignedTasker={isAssignedTasker} autoApprovalTimer={autoApprovalTimer} hasPendingAmendment={!!pendingAmendment} hasDeclinedAmendment={!!declinedAmendment} resolvedAmendment={resolvedAmendment} hasActiveEscalation={!!activeEscalation} hasBindingResolution={hasBindingResolution} />

                  {/* Pricing Info */}
                  <TaskPricingSection isUrgent={task.isUrgent} isRemote={task.isRemote} location={task.location} statusUpdatedAt={statusUpdatedAt || undefined} />
                </div>
              </div>

              {/* Desktop: Title Section Only (Status moved to sidebar) */}
              <div className="hidden lg:block mt-6">
                <div className="bg-card rounded-2xl border border-border px-6 py-5">
                  <TaskTitleSection taskId={task.id} title={task.title} category={task.category} totalBidCount={totalBidCount} budget={task.budget} originalBudget={task.originalBudget} acceptedBidAmount={task.acceptedBidAmount} onShare={handleShare} />
                </div>
              </div>

              {/* Gray Divider - Mobile Only */}
              <div className="h-2 bg-background lg:hidden" />

              {/* Description Section */}
              <div className="lg:mt-4">
                <div className="lg:bg-card lg:rounded-2xl lg:border lg:border-border">
                  <TaskSection title="Description">
                    <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">
                      {task.description}
                    </p>
                  </TaskSection>
                </div>
              </div>

              {/* Timing & Schedule Section */}
              {(task.dateOption || task.hasPreferredTime || task.isUrgent) && <>
                  <div className="h-2 bg-background lg:hidden" />
                  <div className="lg:mt-4">
                    <div className="lg:bg-card lg:rounded-2xl lg:border lg:border-border">
                      <TaskSection title="When Needed" icon={<Calendar className="h-5 w-5" />}>
                        <TaskTimingSection dateOption={task.dateOption} specificDate={task.specificDate} hasPreferredTime={task.hasPreferredTime} preferredTime={task.preferredTime} isUrgent={task.isUrgent} />
                      </TaskSection>
                    </div>
                  </div>
                </>}

              {/* Task Lifecycle Timeline */}
              {task.createdAt && <>
                  <div className="h-2 bg-background lg:hidden" />
                  <div className="lg:mt-4">
                    <div className="lg:bg-card lg:rounded-2xl lg:border lg:border-border">
                      <TaskSection title="Progress">
                        <TaskLifecycleTimeline status={task.status as any} escrowStatus={escrowDetails?.status} createdAt={task.createdAt} updatedAt={task.updated_at} statusHistory={statusHistory} />
                      </TaskSection>
                    </div>
                  </div>
                </>}


              {/* Requirements Section */}
              {task.requirements && task.requirements.length > 0 && <>
                  <div className="h-2 bg-background lg:hidden" />
                  <div className="lg:mt-4">
                    <div className="lg:bg-card lg:rounded-2xl lg:border lg:border-border">
                      <TaskSection title="Requirements" icon={<CheckSquare className="h-5 w-5" />} badge={<Badge variant="secondary" className="ml-2 text-xs">
                            {task.requirements.length}
                          </Badge>}>
                        <ul className="space-y-2">
                          {task.requirements.map((req, index) => <li key={index} className="flex items-start gap-2 text-sm text-foreground">
                              <CheckSquare className="h-4 w-4 text-success mt-0.5 shrink-0" />
                              {req}
                            </li>)}
                        </ul>
                      </TaskSection>
                    </div>
                  </div>
                </>}

              {/* Location Section - visible for all statuses and roles when location exists */}
              {task.location && <>
                  <div className="h-2 bg-background lg:hidden" />
                  <div className="lg:mt-4">
                    <div className="lg:bg-card lg:rounded-2xl lg:border lg:border-border">
                      <TaskSection title="Location" badge={locationDistance !== null && <span className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">
                              <MapPin className="h-3 w-3" />
                              {locationDistance < 1 ? `${(locationDistance * 1000).toFixed(0)}m` : `${locationDistance.toFixed(1)}km`} away
                            </span>}>
                        <TaskLocationCard location={task.location} mapUrl={task.mapUrl} onDistanceChange={setLocationDistance} />
                      </TaskSection>
                    </div>
                  </div>
                </>}

              {/* Gray Divider - Mobile Only */}
              <div className="h-2 bg-background lg:hidden" />

              {/* Posted By Section - Mobile Only (on desktop it's in sidebar) */}
              <div className="lg:hidden">
                <TaskSection title={<>Posted By<span className="text-xs text-muted-foreground font-normal ml-auto">{task.timeAgo}</span></>}>
                  <TaskClientCard name={task.postedBy?.name || 'User'} avatarUrl={task.postedBy?.avatar} rating={task.postedBy?.rating} reviewCount={task.postedBy?.reviewCount} location={task.postedBy?.location} memberSince={task.postedBy?.memberSince} />
                </TaskSection>
              </div>

              {/* Accepted Bid Info - For assigned tasks */}
              {isTaskAssigned && acceptedBid && <>
                  <div className="h-2 bg-background lg:hidden" />
                  <div className="lg:mt-4">
                    <div className="lg:bg-card lg:rounded-2xl lg:border lg:border-border">
                      <TaskSection title={<div className="flex items-center justify-between w-full">
                            <span>Accepted Bid</span>
                            {acceptedBid.updated_at && <span className="text-xs font-normal text-muted-foreground">
                                {formatDistanceToNow(new Date(acceptedBid.updated_at), {
                        addSuffix: true
                      })}
                              </span>}
                          </div>} icon={<CheckCircle className="h-5 w-5 text-success" />}>
                        <div className="space-y-4">
                          {/* Tasker Profile - For clients */}
                          {isTaskOwner && taskerProfile && <div className="flex items-center space-x-3 p-3 bg-success/5 border border-success/20 rounded-xl cursor-pointer hover:bg-success/10 transition-colors active:scale-[0.99]" onClick={() => navigate(`/taskers/${acceptedBid.tasker_id}`)}>
                              <Avatar className="w-12 h-12 border-2 border-success/30">
                                <AvatarImage src={taskerProfile.avatar_url || ''} />
                                <AvatarFallback className="bg-success/10 text-success font-semibold">
                                  {taskerProfile.first_name?.[0]}{taskerProfile.last_name?.[0]}
                                </AvatarFallback>
                              </Avatar>
                              <div className="flex-1 min-w-0">
                                <p className="text-base font-semibold text-foreground">
                                  {taskerProfile.first_name} {taskerProfile.last_name?.charAt(0)}.
                                </p>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <div className="flex items-center text-xs text-muted-foreground">
                                    <Star className="h-3 w-3 text-warning mr-1 fill-warning" />
                                    <span>
                                      {taskerProfile.rating ? `${Number(taskerProfile.rating).toFixed(1)}` : 'New'}
                                    </span>
                                    {taskerProfile.total_reviews && taskerProfile.total_reviews > 0 && <span className="ml-1">({taskerProfile.total_reviews})</span>}
                                  </div>
                                  {taskerProfile.kyc_status === 'verified' && <Badge variant="secondary" className="gap-0.5 text-[9px] px-1.5 py-0 bg-green-500/10 text-green-600 border-green-500/30">
                                      <Shield className="h-2.5 w-2.5" />
                                      Verified
                                    </Badge>}
                                </div>
                              </div>
                              <ArrowLeft className="h-4 w-4 text-muted-foreground rotate-180" />
                            </div>}

                          {/* Amount and ETA */}
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <p className="text-sm text-muted-foreground">Agreed Amount</p>
                              <p className="text-sm font-semibold text-success">R{acceptedBid.amount}</p>
                            </div>
                            <div className="flex items-center justify-between">
                              <p className="text-sm text-muted-foreground">Estimated Completion</p>
                              <p className="text-sm font-semibold text-foreground">
                                {acceptedBid.eta_days ? `${acceptedBid.eta_days} ${acceptedBid.eta_days === 1 ? 'day' : 'days'}` : 'Flexible'}
                              </p>
                            </div>
                          </div>
                          
                          {acceptedBid.message && <div className="pt-2 border-t border-border">
                              <p className="text-xs text-muted-foreground mb-1">Tasker's Message:</p>
                              <p className="text-sm text-foreground italic">"{acceptedBid.message}"</p>
                            </div>}

                          {isTaskOwner && <div className="pt-2 border-t border-border">
                              <div className="flex items-center justify-between text-sm font-semibold">
                                <span className="text-foreground flex items-center gap-1.5">
                                  {["completed", "in_progress", "awaiting_review", "funded", "assigned_funded", "in_escrow", "completion_requested", "issue_raised", "amendment_approved"].includes(task.status) || ["escrow_funded", "started", "releasable", "released"].includes(escrowDetails?.status || "") ? <>
                                        <CheckCircle className="h-4 w-4 text-success" />
                                        You paid
                                      </> : <>
                                        <Clock className="h-4 w-4 text-muted-foreground" />
                                        You'll pay
                                      </>}
                                </span>
                                <span className="text-primary">R{acceptedBid.amount.toFixed(2)}</span>
                              </div>
                            </div>}

                        </div>
                      </TaskSection>
                    </div>
                  </div>
                </>}

              {/* Completion Evidence - Shows for any status that has passed through completion request */}
              {['awaiting_review', 'completion_requested', 'completed', 'disputed'].includes(task.status) && task.completion_evidence && task.completion_evidence.length > 0 && <>
                  <div className="h-2 bg-background lg:hidden" />
                  <div className="lg:mt-4">
                    <div className="lg:bg-card lg:rounded-2xl lg:border lg:border-border">
                      <TaskSection title={<div className="flex items-center justify-between w-full">
                            <span>{task.status === 'completed' ? "Work Submitted ✓" : "Work Submitted"}</span>
                            {task.completion_requested_at && <span className="text-xs font-normal text-muted-foreground">
                                {formatDistanceToNow(new Date(task.completion_requested_at), {
                        addSuffix: true
                      })}
                              </span>}
                          </div>} icon={<FileText className="h-5 w-5" />}>
                        <div className="space-y-2">
                          {/* Completion Notes */}
                          {task.completion_evidence.some((e: any) => e.type === "notes" && (e.content || e.description)) && <div>
                              <p className="text-xs text-muted-foreground mb-1">Completion Notes:</p>
                              {task.completion_evidence.filter((e: any) => e.type === "notes" && (e.content || e.description)).map((evidence: any, idx: number) => <p key={idx} className="text-sm text-foreground italic">"{evidence.content ?? evidence.description}"</p>)}
                            </div>}

                          {/* Evidence Photos */}
                          {(() => {
                        const photos = task.completion_evidence!.filter((e: any) => e.type === "file" && e.url).map((e: any) => e.url);
                        if (photos.length === 0) return null;
                        const hasNotes = task.completion_evidence.some((e: any) => e.type === "notes" && (e.content || e.description));
                        return <div className={hasNotes ? "pt-2 border-t border-border" : ""}>
                                <p className="text-xs text-muted-foreground mb-2">Attached Evidence:</p>
                                <div className="grid grid-cols-4 gap-2">
                                  {photos.map((photo: string, idx: number) => <div key={idx} className="aspect-square overflow-hidden cursor-pointer hover:opacity-90 transition-opacity rounded-xl" onClick={() => {
                              setPhotoGalleryPhotos(photos);
                              setPhotoGalleryInitialIndex(idx);
                              setPhotoGalleryInitialView("fullscreen");
                              setIsPhotoGalleryOpen(true);
                            }}>
                                      <img src={photo} alt={`Evidence ${idx + 1}`} className="w-full h-full object-cover rounded-xl" loading="lazy" />
                                    </div>)}
                                </div>
                              </div>;
                      })()}
                        </div>
                      </TaskSection>
                    </div>
                  </div>
                </>}

              {/* Pending Amendment - For both tasker and client (active request) */}
              {(isAssignedTasker || isTaskOwner) && task.status === "issue_raised" && pendingAmendment && (() => {
                const issueConfig = getIssueTypeConfig(pendingAmendment);
                const IssueIcon = issueConfig.icon;
                return <>
                  <div className="h-2 bg-background lg:hidden" />
                  <div className="lg:mt-4">
                    <div className="lg:bg-card lg:rounded-2xl lg:border lg:border-border">
                      <TaskSection 
                        title={<>
                          {issueConfig.label}
                          {pendingAmendment.revision_count != null && pendingAmendment.revision_count > 0 && (
                            <span className="text-xs text-muted-foreground font-normal ml-1">(Revision {pendingAmendment.revision_count})</span>
                          )}
                          <span className="text-xs text-muted-foreground font-normal ml-1">• {formatDistanceToNow(new Date(pendingAmendment.created_at), { addSuffix: true }).replace('about ', '')}</span>
                        </>} 
                        icon={<IssueIcon className={cn("h-5 w-5", issueConfig.colorClass)} />} 
                        badge={<span className={cn("text-xs font-medium px-2 py-1 rounded-full capitalize", issueConfig.bgClass, issueConfig.colorClass)}>Pending</span>}
                      >
                        <div className="space-y-3">
                          {/* Issue Category - matches "What's the issue?" / "Why do you need more time?" from modal */}
                          <div className="p-4 rounded-xl bg-success/5 border border-success/20">
                            <div className="flex items-center gap-2 mb-1">
                              <AlertCircle className="h-3.5 w-3.5 text-success" />
                              <p className="text-xs font-semibold text-success">
                                {pendingAmendment.issue_type === 'extend_inspection' ? "Why more time is needed" : "What's the issue?"}
                              </p>
                            </div>
                            <p className="text-sm text-foreground">
                              {pendingAmendment.reason_category.replace(/_/g, " ").replace(/\b\w/g, (l: string) => l.toUpperCase())}
                            </p>
                          </div>
                          
                          {/* Client's Description - matches "Describe the issue" / "Explain why you need more time" from modal */}
                          <div className="p-4 rounded-xl bg-success/5 border border-success/20">
                            <div className="flex items-center gap-2 mb-1">
                              <FileText className="h-3.5 w-3.5 text-success" />
                              <p className="text-xs font-semibold text-success">
                                {pendingAmendment.issue_type === 'extend_inspection' ? "Explanation" : "Issue Description"}
                              </p>
                            </div>
                            <p className="text-sm text-foreground whitespace-pre-wrap">{pendingAmendment.reason_details}</p>
                          </div>
                          
                          {/* What needs to be fixed? - for rework only */}
                          {pendingAmendment.proposed_changes && (
                            <div className="p-4 rounded-xl bg-success/5 border border-success/20">
                              <div className="flex items-center gap-2 mb-1">
                                <RefreshCw className="h-3.5 w-3.5 text-success" />
                                <p className="text-xs font-semibold text-success">What needs to be fixed?</p>
                              </div>
                              <p className="text-sm text-foreground whitespace-pre-wrap">{pendingAmendment.proposed_changes}</p>
                            </div>
                          )}
                          
                          {/* Days to fix & Days to review - for rework requests */}
                          {pendingAmendment.issue_type === 'rework' && (pendingAmendment.proposed_days_to_deliver || pendingAmendment.proposed_days_to_inspect) && (
                            <div className="grid grid-cols-2 gap-3">
                              {pendingAmendment.proposed_days_to_deliver != null && (
                                <div className="p-4 rounded-xl bg-success/5 border border-success/20">
                                  <div className="flex items-center gap-2 mb-1">
                                    <Calendar className="h-3.5 w-3.5 text-success" />
                                    <p className="text-xs font-semibold text-success">Days to fix</p>
                                  </div>
                                  <p className="text-sm text-foreground font-medium">{pendingAmendment.proposed_days_to_deliver} day{pendingAmendment.proposed_days_to_deliver > 1 ? 's' : ''}</p>
                                </div>
                              )}
                              {pendingAmendment.proposed_days_to_inspect != null && (
                                <div className="p-4 rounded-xl bg-success/5 border border-success/20">
                                  <div className="flex items-center gap-2 mb-1">
                                    <Clock className="h-3.5 w-3.5 text-success" />
                                    <p className="text-xs font-semibold text-success">Days to review</p>
                                  </div>
                                  <p className="text-sm text-foreground font-medium">{pendingAmendment.proposed_days_to_inspect} day{pendingAmendment.proposed_days_to_inspect > 1 ? 's' : ''}</p>
                                </div>
                              )}
                            </div>
                          )}
                          
                          {/* Additional days needed - for extend_inspection only */}
                          {pendingAmendment.issue_type === 'extend_inspection' && pendingAmendment.proposed_days_to_inspect != null && (
                            <div className="p-4 rounded-xl bg-success/5 border border-success/20">
                              <div className="flex items-center gap-2 mb-1">
                                <Clock className="h-3.5 w-3.5 text-success" />
                                <p className="text-xs font-semibold text-success">Additional days needed</p>
                              </div>
                              <p className="text-sm text-foreground font-medium">{pendingAmendment.proposed_days_to_inspect} day{pendingAmendment.proposed_days_to_inspect > 1 ? 's' : ''}</p>
                            </div>
                          )}
                          
                          {/* Proposed Discount - for discount requests */}
                          {pendingAmendment.proposed_refund != null && pendingAmendment.proposed_refund > 0 && (
                            <div className="p-4 rounded-xl bg-success/5 border border-success/20">
                              <div className="flex items-center gap-2 mb-1">
                                <DollarSign className="h-3.5 w-3.5 text-success" />
                                <p className="text-xs font-semibold text-success">Proposed Discount</p>
                              </div>
                              <p className="text-sm text-foreground font-medium">R{pendingAmendment.proposed_refund.toFixed(2)}</p>
                            </div>
                          )}
                          
                          {/* Evidence Photos */}
                          {pendingAmendment.attachments && Array.isArray(pendingAmendment.attachments) && pendingAmendment.attachments.length > 0 && (
                            <div className="p-4 rounded-xl bg-success/5 border border-success/20">
                              <div className="flex items-center gap-2 mb-2">
                                <FileText className="h-3.5 w-3.5 text-success" />
                                <p className="text-xs font-semibold text-success">Evidence Photos</p>
                              </div>
                              <div className="grid grid-cols-4 gap-2">
                                {(pendingAmendment.attachments as string[]).map((photo: string, idx: number) => (
                                  <div 
                                    key={idx} 
                                    className="aspect-square overflow-hidden cursor-pointer hover:opacity-90 transition-opacity rounded-xl"
                                    onClick={() => {
                                      setPhotoGalleryPhotos(pendingAmendment.attachments as string[]);
                                      setPhotoGalleryInitialIndex(idx);
                                      setPhotoGalleryInitialView("fullscreen");
                                      setIsPhotoGalleryOpen(true);
                                    }}
                                  >
                                    <img src={photo} alt={`Evidence ${idx + 1}`} className="w-full h-full object-cover rounded-xl" loading="lazy" />
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </TaskSection>
                    </div>
                  </div>
                </>;
              })()}

              {/* Resolved Amendments - Only show if there's NO pending amendment (show only latest issue) */}
              {!pendingAmendment && amendments && amendments.length > 0 && amendments.some(a => a.status !== 'pending') && (() => {
                const resolvedAmendments = amendments.filter(a => a.status !== 'pending');
                const latestAmendment = resolvedAmendments[0];
                const latestIssueConfig = latestAmendment ? getIssueTypeConfig(latestAmendment) : null;
                const LatestIssueIcon = latestIssueConfig?.icon || AlertCircle;
                const isLatestApproved = latestAmendment?.status === 'approved' || latestAmendment?.status === 'amendment_approved';
                const isLatestRejected = latestAmendment?.status === 'rejected' || latestAmendment?.status === 'amendment_rejected';
                
                return <>
                  <div className="h-2 bg-background lg:hidden" />
                  <div className="lg:mt-4">
                    <div className="lg:bg-card lg:rounded-2xl lg:border lg:border-border">
                      <TaskSection 
                        title={(() => {
                          const timeAgo = latestAmendment?.responded_at 
                            ? formatDistanceToNow(new Date(latestAmendment.responded_at), { addSuffix: true }).replace('about ', '')
                            : '';
                          return <>
                            {latestIssueConfig?.label || 'Issue'}
                            {latestAmendment?.revision_count != null && latestAmendment.revision_count > 0 && (
                              <span className="text-xs text-muted-foreground font-normal ml-1">(Revision {latestAmendment.revision_count})</span>
                            )}
                            {timeAgo && <span className="text-xs text-muted-foreground font-normal ml-1">• {timeAgo}</span>}
                          </>;
                        })()}
                        icon={<LatestIssueIcon className={cn(
                          "h-5 w-5",
                          isLatestApproved ? "text-success" : isLatestRejected ? "text-destructive" : latestIssueConfig?.colorClass || "text-muted-foreground"
                        )} />}
                        badge={
                          <span className={cn(
                            "text-xs font-medium px-2 py-1 rounded-full capitalize",
                            isLatestApproved && "bg-success/[0.08] text-success",
                            isLatestRejected && "bg-destructive/[0.08] text-destructive",
                            !isLatestApproved && !isLatestRejected && "bg-muted text-muted-foreground"
                          )}>
                            {isLatestApproved ? 'Approved' : isLatestRejected ? 'Declined' : latestAmendment?.status?.replace(/_/g, ' ')}
                          </span>
                        }
                      >
                        <div className="space-y-4">
                          {/* Only show the latest resolved amendment */}
                          {(() => {
                            const amendment = resolvedAmendments[0];
                            const issueConfig = getIssueTypeConfig(amendment);
                            const isApproved = amendment.status === 'approved' || amendment.status === 'amendment_approved';
                            const isRejected = amendment.status === 'rejected' || amendment.status === 'amendment_rejected';
                            
                            // Use status-based colors for resolved items
                            const colorClass = isApproved ? "text-success" : isRejected ? "text-destructive" : issueConfig.colorClass;
                            const bgClass = isApproved ? "bg-success/[0.08]" : isRejected ? "bg-destructive/[0.08]" : issueConfig.bgClass;
                            const borderClass = isApproved ? "border-success" : isRejected ? "border-destructive" : issueConfig.borderClass;
                            
                            // Check if this amendment was resolved via escalation (has marketplace decision)
                            const hasEscalationDecision = amendment.marketplace_decision && amendment.escalated_at;
                            
                            return (
                              <div key={amendment.id} className="space-y-3">
                                
                                {/* Show original issue details ONLY if not resolved via escalation */}
                                {!hasEscalationDecision && (
                                  <>
                                    {/* Issue Category */}
                                    <div className="p-4 rounded-xl bg-success/5 border border-success/20">
                                      <div className="flex items-center gap-2 mb-1">
                                        <AlertCircle className="h-3.5 w-3.5 text-success" />
                                        <p className="text-xs font-semibold text-success">Issue</p>
                                      </div>
                                      <p className="text-sm text-foreground">
                                        {amendment.reason_category.replace(/_/g, " ").replace(/\b\w/g, (l: string) => l.toUpperCase())}
                                      </p>
                                    </div>
                                    
                                    {/* Client's Description */}
                                    {amendment.reason_details && (
                                      <div className="p-4 rounded-xl bg-success/5 border border-success/20">
                                        <div className="flex items-center gap-2 mb-1">
                                          <FileText className="h-3.5 w-3.5 text-success" />
                                          <p className="text-xs font-semibold text-success">Client's Description</p>
                                        </div>
                                        <p className="text-sm text-foreground whitespace-pre-wrap">{amendment.reason_details}</p>
                                      </div>
                                    )}
                                    
                                    {/* Changes Requested - for rework */}
                                    {amendment.proposed_changes && (
                                      <div className="p-4 rounded-xl bg-success/5 border border-success/20">
                                        <div className="flex items-center gap-2 mb-1">
                                          <RefreshCw className="h-3.5 w-3.5 text-success" />
                                          <p className="text-xs font-semibold text-success">Changes Requested</p>
                                        </div>
                                        <p className="text-sm text-foreground whitespace-pre-wrap">{amendment.proposed_changes}</p>
                                      </div>
                                    )}
                                    
                                    {/* Timeline - for rework requests - split into two panels like pending amendments */}
                                    {(amendment.proposed_days_to_deliver || amendment.proposed_days_to_inspect) && (
                                      <div className={`grid gap-3 ${amendment.proposed_days_to_deliver != null && amendment.proposed_days_to_inspect != null ? 'grid-cols-2' : 'grid-cols-1'}`}>
                                        {amendment.proposed_days_to_deliver != null && (
                                          <div className="p-4 rounded-xl bg-success/5 border border-success/20">
                                            <div className="flex items-center gap-2 mb-1">
                                              <Calendar className="h-3.5 w-3.5 text-success" />
                                              <p className="text-xs font-semibold text-success">Days to fix</p>
                                            </div>
                                            <p className="text-sm text-foreground font-medium">{amendment.proposed_days_to_deliver} day{amendment.proposed_days_to_deliver > 1 ? 's' : ''}</p>
                                          </div>
                                        )}
                                        {amendment.proposed_days_to_inspect != null && (
                                          <div className="p-4 rounded-xl bg-success/5 border border-success/20">
                                            <div className="flex items-center gap-2 mb-1">
                                              <Clock className="h-3.5 w-3.5 text-success" />
                                              <p className="text-xs font-semibold text-success">Days to review</p>
                                            </div>
                                            <p className="text-sm text-foreground font-medium">{amendment.proposed_days_to_inspect} day{amendment.proposed_days_to_inspect > 1 ? 's' : ''}</p>
                                          </div>
                                        )}
                                      </div>
                                    )}
                                    
                                    {/* Proposed Discount - for discount requests */}
                                    {amendment.proposed_refund != null && amendment.proposed_refund > 0 && (
                                      <div className="p-4 rounded-xl bg-success/5 border border-success/20">
                                        <div className="flex items-center gap-2 mb-1">
                                          <DollarSign className="h-3.5 w-3.5 text-success" />
                                          <p className="text-xs font-semibold text-success">Proposed Discount</p>
                                        </div>
                                        <p className="text-sm text-foreground font-medium">R{amendment.proposed_refund.toFixed(2)}</p>
                                      </div>
                                    )}
                                    
                                    {/* Evidence Photos */}
                                    {amendment.attachments && Array.isArray(amendment.attachments) && amendment.attachments.length > 0 && (
                                      <div className="p-4 rounded-xl bg-success/5 border border-success/20">
                                        <div className="flex items-center gap-2 mb-2">
                                          <FileText className="h-3.5 w-3.5 text-success" />
                                          <p className="text-xs font-semibold text-success">Evidence Photos</p>
                                        </div>
                                        <div className="grid grid-cols-4 gap-2">
                                          {(amendment.attachments as string[]).map((photo: string, photoIdx: number) => (
                                            <div 
                                              key={photoIdx} 
                                              className="aspect-square overflow-hidden cursor-pointer hover:opacity-90 transition-opacity rounded-xl"
                                              onClick={() => {
                                                setPhotoGalleryPhotos(amendment.attachments as string[]);
                                                setPhotoGalleryInitialIndex(photoIdx);
                                                setPhotoGalleryInitialView("fullscreen");
                                                setIsPhotoGalleryOpen(true);
                                              }}
                                            >
                                              <img src={photo} alt={`Evidence ${photoIdx + 1}`} className="w-full h-full object-cover rounded-xl" loading="lazy" />
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    )}
                                    
                                    {/* Tasker Response */}
                                    {amendment.tasker_response && (
                                      <div className="p-4 rounded-xl bg-accent border border-accent-foreground/20">
                                        <div className="flex items-center gap-2 mb-1">
                                          <MessageCircle className="h-3.5 w-3.5 text-accent-foreground" />
                                          <p className="text-xs font-semibold text-accent-foreground">Tasker Response</p>
                                        </div>
                                        <p className="text-sm text-foreground whitespace-pre-wrap">{amendment.tasker_response}</p>
                                      </div>
                                    )}
                                  </>
                                )}
                                
                                {/* Escalation Outcome - Show when support has made a decision */}
                                {resolvedAmendment && resolvedAmendment.id === amendment.id && (
                                  <EscalationResolutionCard amendment={resolvedAmendment} />
                                )}
                              </div>
                            );
                          })()}
                        </div>
                      </TaskSection>
                    </div>
                  </div>
                </>;
              })()}

              {/* Dispute Info - Shows for disputed tasks OR completed tasks that had a dispute */}
              {taskDispute && (task.status === "disputed" || task.status === "completed" && taskDispute.status === 'resolved') && <>
                  <div className="h-2 bg-background lg:hidden" />
                  <div className="lg:mt-4">
                    <div className="lg:bg-card lg:rounded-2xl lg:border lg:border-border">
                      <TaskSection title={<div className="flex items-center justify-between w-full">
                            <span>{taskDispute.status === 'resolved' ? "Dispute Resolved ✓" : "Dispute Details"}</span>
                            {taskDispute.resolved_at && <span className="text-xs font-normal text-muted-foreground">
                                {formatDistanceToNow(new Date(taskDispute.resolved_at), {
                        addSuffix: true
                      })}
                              </span>}
                          </div>} icon={<AlertCircle className={cn("h-5 w-5", taskDispute.status === 'resolved' ? "text-muted-foreground" : "text-destructive")} />}>
                        <div className="space-y-3">
                          <div className="p-4 rounded-xl bg-success/5 border border-success/20">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-sm font-medium text-success">Status</span>
                              <Badge className={taskDispute.status === 'open' ? 'bg-destructive/[0.08] text-destructive' : 'bg-success/[0.08] text-success'}>
                                {taskDispute.status === 'open' ? 'Under Review' : 'Resolved'}
                              </Badge>
                            </div>
                          </div>
                          <div className="p-4 rounded-xl bg-success/5 border border-success/20">
                            <p className="text-xs font-semibold text-success mb-1">Reason</p>
                            <p className="text-sm text-foreground whitespace-pre-wrap">{taskDispute.reason}</p>
                          </div>
                          {taskDispute.status === 'resolved' && taskDispute.resolution && <div className="p-4 rounded-xl bg-success/5 border border-success/20">
                              <p className="text-xs font-semibold text-success mb-1">Resolution</p>
                              <p className="text-sm text-foreground whitespace-pre-wrap">{taskDispute.resolution}</p>
                            </div>}
                          {taskDispute.status === 'open' && <div className="p-4 rounded-xl bg-success/5 border border-success/20">
                              <div className="flex items-center gap-2 text-warning mb-1">
                                <Clock className="h-4 w-4" />
                                <span className="text-sm font-medium">Under Review</span>
                              </div>
                              <p className="text-xs text-muted-foreground">
                                Our team is reviewing this dispute. Resolution typically takes 2-5 business days.
                              </p>
                            </div>}
                        </div>
                      </TaskSection>
                    </div>
                  </div>
                </>}
              {/* Similar Tasks Section */}
              <SimilarTasksSection taskId={task.id} categorySlug={task.categorySlug} />

              {/* Cancellation Policy for Taskers viewing Open Tasks */}
              {isTasker && task.status === 'open' && !isTaskOwner && (
                <>
                  <div className="h-2 bg-background" />
                  <div className="bg-card px-4 py-4 lg:mt-4 lg:rounded-2xl lg:border lg:border-border">
                    <h3 className="text-sm font-semibold mb-1">Cancellation policy</h3>
                    <p className="text-sm text-muted-foreground">
                      If you are responsible for cancelling this task, a Cancellation Fee will be deducted from your next payment payout(s).
                    </p>
                  </div>
                </>
              )}

              {/* Divider */}
              {shouldShowBecomeTaskerInvite && <div className="h-2 bg-background lg:hidden" />}

              {/* Become Tasker Invite */}
              {shouldShowBecomeTaskerInvite && <div className="bg-card px-4 py-6 lg:mt-4 lg:rounded-2xl lg:border lg:border-border">
                  <BecomeTaskerInvite />
                </div>}
              
              {/* Bottom spacing for sticky bar */}
              
            </main>

            {/* Desktop Sidebar - Right Column */}
            <aside className="hidden lg:block lg:w-80 xl:w-96 lg:flex-shrink-0">
              <div className="lg:sticky lg:top-6 space-y-4">
                {/* Status & Pricing Card */}
                <div className="bg-card rounded-2xl border border-border p-5 space-y-4">
                  <TaskStatusBanner status={task.status} escrowStatus={escrowDetails?.status} timeAgo={task.timeAgo} bidCount={totalBidCount} isTaskOwner={isTaskOwner} isAssignedTasker={isAssignedTasker} autoApprovalTimer={autoApprovalTimer} hasPendingAmendment={!!pendingAmendment} hasDeclinedAmendment={!!declinedAmendment} resolvedAmendment={resolvedAmendment} hasActiveEscalation={!!activeEscalation} hasBindingResolution={hasBindingResolution} />
                  
                  <div className="border-t border-border pt-4">
                    <TaskPricingSection isUrgent={task.isUrgent} isRemote={task.isRemote} location={task.location} statusUpdatedAt={statusUpdatedAt || undefined} />
                  </div>

                  {/* Desktop CTA Buttons */}
                  {bottomBarConfig && <div className="border-t border-border pt-4 space-y-3">
                      {bottomBarConfig.primaryAction && <Button onClick={bottomBarConfig.primaryAction.onClick} disabled={bottomBarConfig.primaryAction.disabled || bottomBarConfig.primaryAction.loading} className={cn("w-full h-12 text-base font-semibold rounded-xl", bottomBarConfig.primaryAction.variant as string === "warning" && "bg-warning hover:bg-warning/90 text-warning-foreground", bottomBarConfig.primaryAction.variant as string === "destructive" && "bg-destructive hover:bg-destructive/90 text-destructive-foreground", bottomBarConfig.primaryAction.variant as string !== "warning" && bottomBarConfig.primaryAction.variant as string !== "destructive" && "bg-success hover:bg-success/90 text-success-foreground")}>
                          {bottomBarConfig.primaryAction.loading ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : bottomBarConfig.primaryAction.icon && <span className="mr-2">{bottomBarConfig.primaryAction.icon}</span>}
                          {bottomBarConfig.primaryAction.label}
                        </Button>}
                      {(bottomBarConfig as any).profileIncomplete && (
                        <p className="text-xs text-center text-muted-foreground">
                          <a href="/tasker-onboarding" className="text-primary hover:underline">Complete your profile</a> to submit bids
                        </p>
                      )}
                      {bottomBarConfig.secondaryAction && <Button variant={bottomBarConfig.secondaryAction.variant === "destructive" ? "destructive" : "outline"} onClick={bottomBarConfig.secondaryAction.onClick} className="w-full h-10 rounded-xl">
                          {bottomBarConfig.secondaryAction.icon}
                          <span className="ml-2">{bottomBarConfig.secondaryAction.label || "Message"}</span>
                        </Button>}
                    </div>}
                </div>

                {/* Posted By Card */}
                <div className="bg-card rounded-2xl border border-border p-5">
                  <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center justify-between">Posted By<span className="text-xs text-muted-foreground font-normal">{task.timeAgo}</span></h3>
                  <TaskClientCard name={task.postedBy?.name || 'User'} avatarUrl={task.postedBy?.avatar} rating={task.postedBy?.rating} reviewCount={task.postedBy?.reviewCount} location={task.postedBy?.location} memberSince={task.postedBy?.memberSince} />
                </div>

                {/* Offers Section - Only for task owner on open tasks */}
                {isTaskOwner && task.status === "open" && <div className="bg-card rounded-2xl border border-border p-5">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                        <Gavel className="h-4 w-4" />
                        Offers Received
                      </h3>
                      <Badge className="text-[10px] px-1.5 py-0.5 h-5 bg-primary/10 text-primary border-primary/20">
                        {totalBidCount}
                      </Badge>
                    </div>
                    <TaskBidsPreview bids={bids || []} totalBidCount={totalBidCount} onBidClick={bidId => navigate(`/bid/${bidId}?taskId=${task.id}`)} onViewAllClick={() => setBidsExpanded(true)} isTaskOwner={isTaskOwner} isTasker={isTasker} taskId={task.id} isLoading={bidsLoading} />
                  </div>}

                {/* Accepted Bid Info - For assigned tasks */}
                {isTaskAssigned && acceptedBid && <div className="bg-card rounded-2xl border border-border p-5">
                    <h3 className="text-sm font-semibold text-foreground flex items-center gap-2 mb-3">
                      <CheckCircle className="h-4 w-4 text-success" />
                      Accepted Bid
                    </h3>
                    <div className="space-y-4">
                      {/* Tasker Profile - For clients */}
                      {isTaskOwner && taskerProfile && <div className="flex items-center space-x-3 p-3 bg-success/5 border border-success/20 rounded-xl">
                          <Avatar className="w-12 h-12">
                            <AvatarImage src={taskerProfile.avatar_url || ''} />
                            <AvatarFallback>
                              {taskerProfile.first_name?.[0]}{taskerProfile.last_name?.[0]}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <p className="text-base font-medium text-foreground">
                              {taskerProfile.first_name} {taskerProfile.last_name}
                            </p>
                            <div className="flex items-center text-xs text-muted-foreground">
                              <Star className="h-3 w-3 text-warning mr-1 fill-warning" />
                              <span>
                                {taskerProfile.rating ? `${Number(taskerProfile.rating).toFixed(1)} (${taskerProfile.total_reviews || 0} reviews)` : 'New Tasker'}
                              </span>
                            </div>
                          </div>
                        </div>}

                      {/* Client Profile - For taskers */}
                      {isAssignedTasker && <div className="flex items-center space-x-3 p-3 bg-primary/5 border border-primary/20 rounded-xl">
                          <Avatar className="w-12 h-12">
                            <AvatarImage src={task.postedBy?.avatar || ''} />
                            <AvatarFallback>
                              {(task.postedBy?.name || 'User').split(" ").map(n => n[0]).join("")}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs text-muted-foreground mb-0.5">Posted by</p>
                            <p className="text-base font-medium text-foreground">
                              {task.postedBy?.name || 'User'}
                            </p>
                            {task.postedBy?.rating && <div className="flex items-center text-xs text-muted-foreground">
                              <Star className="h-3 w-3 text-warning mr-1 fill-warning" />
                              <span>
                                {Number(task.postedBy.rating).toFixed(1)} ({task.postedBy?.reviewCount || 0} reviews)
                              </span>
                            </div>}
                          </div>
                        </div>}

                      {/* Amount and ETA */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <p className="text-sm text-muted-foreground">Agreed Amount</p>
                          <p className="text-sm font-semibold text-success">R{acceptedBid.amount}</p>
                        </div>
                        <div className="flex items-center justify-between">
                          <p className="text-sm text-muted-foreground">Estimated Completion</p>
                          <p className="text-sm font-semibold text-foreground">
                            {acceptedBid.eta_days ? `${acceptedBid.eta_days} ${acceptedBid.eta_days === 1 ? 'day' : 'days'}` : 'Flexible'}
                          </p>
                        </div>
                      </div>
                      
                      {acceptedBid.message && <div className="pt-2 border-t border-border">
                          <p className="text-xs text-muted-foreground mb-1">Tasker's Message:</p>
                          <p className="text-sm text-foreground italic">"{acceptedBid.message}"</p>
                        </div>}

                      {isAssignedTasker && <div className="pt-2 border-t border-border space-y-1">
                          {approvedDiscount > 0 && (
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-muted-foreground">Discount applied</span>
                              <span className="text-destructive">-R{approvedDiscount.toFixed(2)}</span>
                            </div>
                          )}
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">Platform fee ({platformFeePercent}%)</span>
                            <span className="text-muted-foreground">-R{platformFee.toFixed(2)}</span>
                          </div>
                          <div className="flex items-center justify-between text-sm font-semibold">
                            <span className="text-foreground">You'll earn</span>
                            <span className="text-success">R{taskerEarnings.toFixed(2)}</span>
                          </div>
                        </div>}
                    </div>
                  </div>}
              </div>
            </aside>
          </div>
        </div>

        {/* Mobile: Offers Section - Only for task owner on open tasks */}
        <div className="lg:hidden">
          {isTaskOwner && task.status === "open" && <>
              <div className="h-2 bg-background" />
              <TaskSection title="Offers Received" icon={<Gavel className="h-5 w-5" />} badge={<Badge className="ml-auto text-[10px] px-1.5 py-0.5 h-5 bg-primary/10 text-primary border-primary/20">
                    {totalBidCount}
                  </Badge>}>
                <TaskBidsPreview bids={bids || []} totalBidCount={totalBidCount} onBidClick={bidId => navigate(`/bid/${bidId}?taskId=${task.id}`)} onViewAllClick={() => setBidsExpanded(true)} isTaskOwner={isTaskOwner} isTasker={isTasker} taskId={task.id} />
              </TaskSection>
            </>}

          {/* Payment to be Received - For assigned tasker on non-completed tasks */}
          {isAssignedTasker && task.status !== "completed" && task.status !== "cancelled" && task.status !== "cancelled_pending_refund" && acceptedBid && <>
              <div className="h-2 bg-background" />
              <TaskSection 
                title={<div className="flex items-center justify-between w-full">
                  <span>Payment to be Received</span>
                </div>} 
                icon={<Wallet className="h-5 w-5 text-primary" />}
              >
                <div className="space-y-3">
                  <div className="p-3 bg-muted/30 rounded-xl">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">Total Amount</span>
                      <span className="text-lg font-bold">R{acceptedBid.amount.toFixed(2)}</span>
                    </div>
                    <div className="flex items-center text-xs text-muted-foreground">
                      <Clock className="h-3 w-3 mr-2" />
                      <span>Payment will be released upon task completion</span>
                    </div>
                  </div>
                  <div className="p-3 bg-muted/30 rounded-xl">
                    <p className="text-xs font-medium text-muted-foreground mb-2">Your Earnings Breakdown</p>
                    <div className="space-y-1 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Task Amount</span>
                        <span>R{acceptedBid.amount.toFixed(2)}</span>
                      </div>
                      {approvedDiscount > 0 && (
                        <div className="flex justify-between text-destructive">
                          <span>Discount Applied</span>
                          <span>-R{approvedDiscount.toFixed(2)}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-muted-foreground">
                        <span>Platform Fee ({platformFeePercent}%)</span>
                        <span>-R{platformFee.toFixed(2)}</span>
                      </div>
                      <Separator className="my-2" />
                      <div className="flex justify-between font-semibold text-success">
                        <span>You'll Earn</span>
                        <span>R{taskerEarnings.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </TaskSection>
            </>}

          {/* Escrow Status - For disputed, cancelled, or completed tasks (Mobile) */}
          {escrowDetails && (task.status === "disputed" || task.status === "cancelled_pending_refund" || task.status === "completed") && <>
              <div className="h-2 bg-background" />
              <TaskSection title={<div className="flex items-center justify-between w-full">
                    <span>{escrowDetails.status === 'released' ? "Payment Released ✓" : "Escrow Status"}</span>
                    {escrowDetails.status === 'released' && escrowDetails.updated_at && <span className="text-xs font-normal text-muted-foreground">
                        {formatDistanceToNow(new Date(escrowDetails.updated_at), {
                addSuffix: true
              })}
                      </span>}
                  </div>} icon={<Shield className={cn("h-5 w-5", escrowDetails.status === 'released' ? "text-success" : "text-primary")} />}>
                <div className="space-y-3">
                  <div className="p-3 bg-muted/30 rounded-xl">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">
                        {escrowDetails.status === 'released' ? 'Amount Released' : 'Amount in Escrow'}
                      </span>
                      <span className="text-lg font-bold">R{(escrowDetails.amount + approvedDiscount).toFixed(2)}</span>
                    </div>
                    {escrowDetails.status === 'released' ? <div className="flex items-center text-xs text-success">
                        <CheckCircle className="h-3 w-3 mr-2" />
                        <span>Payment successfully released</span>
                      </div> : escrowDetails.status === 'refunded' ? <div className="flex items-center text-xs text-muted-foreground">
                        <Shield className="h-3 w-3 mr-2 text-primary" />
                        <span>Funds refunded to client</span>
                      </div> : <div className="flex items-center text-xs text-muted-foreground">
                        <Shield className="h-3 w-3 mr-2 text-primary" />
                        <span>Funds will be allocated based on resolution</span>
                      </div>}
                  </div>
                  {/* Platform fee info for completed tasks */}
                  {task.status === 'completed' && escrowDetails.status === 'released' && escrowDetails.platform_fee_percent && <div className="p-3 bg-muted/30 rounded-xl">
                      <p className="text-xs font-medium text-muted-foreground mb-2">Payment Breakdown</p>
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Original Amount</span>
                          <span>R{(escrowDetails.amount + approvedDiscount).toFixed(2)}</span>
                        </div>
                        {approvedDiscount > 0 && (
                          <div className="flex justify-between text-destructive">
                            <span>Discount Applied</span>
                            <span>-R{approvedDiscount.toFixed(2)}</span>
                          </div>
                        )}
                        <div className="flex justify-between text-muted-foreground">
                          <span>Platform Fee ({escrowDetails.platform_fee_percent}%)</span>
                          <span>-R{(escrowDetails.amount * escrowDetails.platform_fee_percent / 100).toFixed(2)}</span>
                        </div>
                        <Separator className="my-2" />
                        <div className="flex justify-between font-semibold text-success">
                          <span>Tasker Received</span>
                          <span>R{(escrowDetails.amount * (1 - escrowDetails.platform_fee_percent / 100)).toFixed(2)}</span>
                        </div>
                      </div>
                    </div>}
                </div>
              </TaskSection>
            </>}
        </div>

        {/* Sticky Bottom Bar - Keep layout stable while bottom bar config loads */}
        {bottomBarConfig ? (
          <TaskStickyBottomBar {...bottomBarConfig} />
        ) : showBottomBarSkeleton ? (
          <div className="fixed bottom-0 left-0 right-0 bg-card border-t border-border p-3 z-50">
            <div className="flex gap-2">
              <div className="relative overflow-hidden h-10 w-10 rounded-xl bg-muted before:absolute before:inset-0 before:-translate-x-full before:animate-shimmer before:bg-gradient-to-r before:from-transparent before:via-foreground/10 before:to-transparent" />
              <div className="relative overflow-hidden h-10 flex-1 rounded-xl bg-muted before:absolute before:inset-0 before:-translate-x-full before:animate-shimmer before:bg-gradient-to-r before:from-transparent before:via-foreground/10 before:to-transparent" />
            </div>
          </div>
        ) : null}

        {/* Modals */}
        <FullscreenPhotoGallery open={isPhotoGalleryOpen} onClose={() => setIsPhotoGalleryOpen(false)} photos={photoGalleryPhotos.length > 0 ? photoGalleryPhotos : task.photos || []} initialIndex={photoGalleryInitialIndex} initialView={photoGalleryInitialView} />

        <CompletionEvidenceModal open={isEvidenceModalOpen} onOpenChange={setIsEvidenceModalOpen} taskId={task.id} onSubmit={handleRequestCompletion} isSubmitting={requestCompletion.isPending} onClose={() => setIsEvidenceModalOpen(false)} onLoadingChange={(isLoading, message) => setCompletionLoading({
        isLoading,
        message: message || ''
      })} />

        <RaiseIssueModal open={isRaiseIssueModalOpen} onOpenChange={setIsRaiseIssueModalOpen} onSubmit={handleRaiseIssue} isSubmitting={createAmendment.isPending} maxRefundAmount={taskerEarnings} taskId={task.id} />

        {/* Escalation Confirm Modal */}
        <EscalationConfirmModal 
          open={isEscalationModalOpen} 
          onOpenChange={setIsEscalationModalOpen} 
          onConfirm={async (reason) => {
            setIsEscalationModalOpen(false);
            setAmendmentLoading({
              isLoading: true,
              message: 'Escalating issue to support...'
            });
            try {
              const latestDeclinedAmendment = amendments?.find(a => 
                a.status === 'declined' || a.status === 'amendment_rejected'
              );
              await escalateIssue.mutateAsync({
                taskId: task.id,
                amendmentId: latestDeclinedAmendment?.id,
                reason
              });
              setAmendmentLoading({
                isLoading: true,
                message: 'Issue escalated! Redirecting...'
              });
              await new Promise(resolve => setTimeout(resolve, 600));
              navigate('/my-tasks?tab=escalated');
            } catch (error) {
              // Error handled in hook with toast
            } finally {
              setAmendmentLoading({
                isLoading: false,
                message: ''
              });
            }
          }}
          isSubmitting={escalateIssue.isPending}
        />

        {/* Issue Response Sheet */}
        {pendingAmendment && <IssueResponseSheet open={isAmendmentSheetOpen} onOpenChange={setIsAmendmentSheetOpen} response={selectedAmendmentId === pendingAmendment.id ? amendmentResponse : ""} onResponseChange={value => {
        setSelectedAmendmentId(pendingAmendment.id);
        setAmendmentResponse(value);
      }} onAccept={() => handleRespondToAmendment(pendingAmendment.id, true)} onDecline={() => handleRespondToAmendment(pendingAmendment.id, false)} isSubmitting={respondToAmendment.isPending} issue={{
        issueType: pendingAmendment.issue_type,
        reasonCategory: pendingAmendment.reason_category,
        reasonDetails: pendingAmendment.reason_details,
        proposedRefund: pendingAmendment.proposed_refund,
        proposedDaysToDeliver: pendingAmendment.proposed_days_to_deliver,
        proposedDaysToInspect: pendingAmendment.proposed_days_to_inspect,
        proposedChanges: pendingAmendment.proposed_changes,
        attachments: pendingAmendment.attachments as string[] | undefined,
      }} />}

        {/* Cancel Task - Drawer on mobile, Dialog on desktop */}
        {isMobile ? <Drawer open={isCancelDialogOpen} onOpenChange={setIsCancelDialogOpen}>
            <DrawerContent className="px-4 pb-8">
              <DrawerHeader className="text-left">
                <DrawerTitle>Cancel Task</DrawerTitle>
                <DrawerDescription>
                  Are you sure you want to cancel this task? This action cannot be undone and may result in cancellation fees.
                </DrawerDescription>
              </DrawerHeader>
              <div className="space-y-4 px-4">
                <Textarea placeholder="Please provide a reason for cancellation..." value={cancelReason} onChange={e => setCancelReason(e.target.value)} className="min-h-[100px]" />
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setIsCancelDialogOpen(false)} className="flex-1 rounded-full">
                    Keep Task
                  </Button>
                  <Button onClick={handleCancelTask} className="flex-1 rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90" disabled={cancelTask.isPending}>
                    {cancelTask.isPending ? <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Cancelling...
                      </> : "Confirm Cancellation"}
                  </Button>
                </div>
              </div>
            </DrawerContent>
          </Drawer> : <Dialog open={isCancelDialogOpen} onOpenChange={setIsCancelDialogOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Cancel Task</DialogTitle>
                <DialogDescription>
                  Are you sure you want to cancel this task? This action cannot be undone and may result in cancellation fees.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <Textarea placeholder="Please provide a reason for cancellation..." value={cancelReason} onChange={e => setCancelReason(e.target.value)} className="min-h-[100px]" />
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setIsCancelDialogOpen(false)} className="flex-1">
                    Keep Task
                  </Button>
                  <Button onClick={handleCancelTask} className="flex-1 bg-destructive text-destructive-foreground hover:bg-destructive/90" disabled={cancelTask.isPending}>
                    {cancelTask.isPending ? <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Cancelling...
                      </> : "Confirm Cancellation"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>}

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
              <Textarea placeholder="Describe the issue..." value={disputeReason} onChange={e => setDisputeReason(e.target.value)} className="min-h-[100px]" />
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setIsDisputeDialogOpen(false)} className="flex-1">
                  Cancel
                </Button>
                <Button onClick={handleDispute} className="flex-1" disabled={createDispute.isPending}>
                  {createDispute.isPending ? <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Submitting...
                    </> : "Submit Dispute"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Bid Submission Loading Overlay - Rendered at parent level */}
        <LoadingOverlay isOpen={bidSubmissionLoading.isLoading} message={bidSubmissionLoading.message} />

        {/* Completion Submission Loading Overlay - Rendered at parent level */}
        <LoadingOverlay isOpen={completionLoading.isLoading} message={completionLoading.message} />

        {/* Amendment Submission Loading Overlay - Rendered at parent level */}
        <LoadingOverlay isOpen={amendmentLoading.isLoading} message={amendmentLoading.message} />

        {/* Bid Form - Drawer on mobile, Dialog on desktop */}
        {isMobile ? <Drawer open={isBidDialogOpen} onOpenChange={setIsBidDialogOpen}>
            <DrawerContent className="h-[100vh] h-[100dvh] max-h-[100vh] max-h-[100dvh]">
              <DrawerHeader className="px-6 py-2">
                <DrawerTitle>Submit Your Offer</DrawerTitle>
                <DrawerDescription>Provide your best offer for this task</DrawerDescription>
              </DrawerHeader>
              <BidSubmissionForm taskId={task.id} taskBudget={task.budget} taskTitle={task.title} taskLocation={task.location} onSuccess={() => setIsBidDialogOpen(false)} onClose={() => setIsBidDialogOpen(false)} onLoadingChange={(isLoading, message) => setBidSubmissionLoading({
            isLoading,
            message: message || ''
          })} isMobile={isMobile} />
            </DrawerContent>
          </Drawer> : <Dialog open={isBidDialogOpen} onOpenChange={setIsBidDialogOpen}>
            <DialogContent className="max-w-4xl max-h-[90vh] p-0 overflow-hidden">
              <DialogHeader className="px-6 py-4 border-b border-border">
                <DialogTitle>Submit Your Offer</DialogTitle>
                <DialogDescription>Provide your best offer for this task</DialogDescription>
              </DialogHeader>
              <ScrollArea className="max-h-[calc(90vh-80px)]">
                <BidSubmissionForm taskId={task.id} taskBudget={task.budget} taskTitle={task.title} taskLocation={task.location} onSuccess={() => setIsBidDialogOpen(false)} onClose={() => setIsBidDialogOpen(false)} onLoadingChange={(isLoading, message) => setBidSubmissionLoading({
              isLoading,
              message: message || ''
            })} isMobile={isMobile} />
              </ScrollArea>
            </DialogContent>
          </Dialog>}

        {/* Bids Review Sheet */}
        {isTaskOwner && <BidsReviewSheet open={bidsExpanded} onOpenChange={setBidsExpanded} bids={bids || []} totalBidCount={totalBidCount} isMobile={isMobile} processingBid={processingBid} onAccept={handleAcceptBid} onReject={handleRejectBid} onViewBid={bidId => navigate(`/bid/${bidId}?taskId=${task.id}`)} />}

        {/* Message - Drawer on mobile, Dialog on desktop */}
        {isMobile ? <Drawer open={isMessageSheetOpen} onOpenChange={setIsMessageSheetOpen}>
            <DrawerContent className="h-[90vh] h-[90dvh] max-h-[90vh] max-h-[90dvh]">
              <TaskMessageThread taskId={task.id} taskTitle={task.title} onBack={() => setIsMessageSheetOpen(false)} />
            </DrawerContent>
          </Drawer> : <Dialog open={isMessageSheetOpen} onOpenChange={setIsMessageSheetOpen}>
            <DialogContent className="max-w-2xl h-[80vh] p-0 overflow-hidden flex flex-col">
              <TaskMessageThread taskId={task.id} taskTitle={task.title} onBack={() => setIsMessageSheetOpen(false)} />
            </DialogContent>
          </Dialog>}
      </div>
    </>;
};