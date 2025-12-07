import { useState, useEffect } from "react";
import { ArrowLeft, FileText, MapPin, CheckSquare, User, Gavel, MessageSquare, CreditCard, CheckCircle, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription } from "@/components/ui/drawer";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { LoadingOverlay } from "@/components/ui/loading-overlay";
import { TaskPhotoCarousel } from "./TaskPhotoCarousel";
import { TaskTitleSection } from "./TaskTitleSection";
import { TaskPricingSection } from "./TaskPricingSection";
import { TaskSection } from "./TaskSection";
import { TaskStickyBottomBar } from "./TaskStickyBottomBar";
import { TaskClientCard } from "./TaskClientCard";
import { TaskBidsPreview } from "./TaskBidsPreview";
import { TaskLocationCard } from "@/components/task-details/TaskLocationCard";
import { TaskMessageThread } from "@/components/TaskMessageThread";
import { BidSubmissionForm } from "@/components/BidSubmissionForm";
import { BecomeTaskerInvite } from "@/components/BecomeTaskerInvite";
import { PhotoGalleryModal } from "@/components/PhotoGalleryModal";
import { CompletionEvidenceModal } from "@/components/CompletionEvidenceModal";
import { DeclineCompletionModal } from "@/components/DeclineCompletionModal";
import { useBids, useUpdateBidStatus } from "@/hooks/useBids";
import { useEscrow } from "@/hooks/useEscrow";
import { useCompleteTask } from "@/hooks/useCompleteTask";
import { useRequestCompletion } from "@/hooks/useRequestCompletion";
import { useDispute } from "@/hooks/useDispute";
import { useCancelTask } from "@/hooks/useCancelTask";
import { useStartTask } from "@/hooks/useStartTask";
import { usePlatformSettings } from "@/hooks/usePlatformSettings";
import { useAuth } from "@/contexts/AuthContext";
import { useIsMobile } from "@/hooks/use-mobile";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";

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
    }>;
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
  const updateBidStatus = useUpdateBidStatus();
  const completeTask = useCompleteTask();
  const requestCompletion = useRequestCompletion();
  const createDispute = useDispute();
  const cancelTask = useCancelTask();
  const { loadingStage, mutation: startTask } = useStartTask();
  const { data: platformSettings } = usePlatformSettings();
  const platformFeePercent = platformSettings?.platformFeePercent || 8;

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

  // Calculate earnings for tasker
  const taskerEarnings = acceptedBid ? acceptedBid.amount * (1 - platformFeePercent / 100) : 0;

  // Determine bottom bar config based on status and role
  const getBottomBarConfig = () => {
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

    // Tasker - Ready to start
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

    // Tasker - In progress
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

    // Client - Awaiting review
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
      };
    }

    // Client - Assigned, awaiting payment
    if (isTaskOwner && task.status === "assigned" && escrowDetails?.status === "pending_deposit") {
      return {
        budget: `R${escrowDetails?.amount || acceptedBid?.amount || 0}`,
        budgetLabel: "Amount Due",
        primaryAction: {
          label: "Pay Now",
          icon: <CreditCard className="h-5 w-5" />,
          onClick: async () => {
            if (!escrowDetails?.provider_ref) return;
            setProcessingBid(true);
            try {
              const { data } = await supabase.functions.invoke("get-checkout-link", {
                body: { tradeSafeId: escrowDetails.provider_ref }
              });
              if (data?.checkoutUrl) {
                window.location.href = data.checkoutUrl;
              }
            } catch (error) {
              toast.error("Failed to load payment page");
              setProcessingBid(false);
            }
          },
          loading: processingBid,
          variant: "success" as const,
        },
        secondaryAction: {
          icon: <MessageSquare className="h-5 w-5" />,
          onClick: () => setIsMessageSheetOpen(true),
        },
      };
    }

    return null;
  };

  const bottomBarConfig = getBottomBarConfig();

  return (
    <>
      <LoadingOverlay isOpen={loadingStage !== "idle"} message="Starting task..." />
      
      <div className="min-h-screen bg-background pb-32">
        {/* Mobile Header */}
        {onBack && (
          <div className="md:hidden bg-primary fixed top-0 left-0 right-0 z-50">
            <div className="flex items-center gap-3 px-2 py-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={onBack}
                className="h-9 w-9 text-primary-foreground hover:bg-primary-foreground/10"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <h1 className="text-base font-semibold text-primary-foreground truncate">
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

        <main className={cn("md:max-w-4xl md:mx-auto", onBack && "pt-14 md:pt-0")}>
          {/* Photo Carousel - Full Width */}
          <TaskPhotoCarousel
            photos={task.photos || []}
            categorySlug={task.categorySlug}
            onPhotoClick={(url) => {
              setSelectedPhotoUrl(url);
              setIsPhotoGalleryOpen(true);
            }}
          />

          {/* Title Section - White Card */}
          <TaskTitleSection
            title={task.title}
            category={task.category}
            totalBidCount={totalBidCount}
            onShare={handleShare}
          />

          {/* Gray Divider */}
          <div className="h-2 bg-muted" />

          {/* Pricing Section - White Card */}
          <TaskPricingSection
            budget={task.budget}
            isUrgent={task.isUrgent}
            isRemote={task.isRemote}
            location={task.location}
            timeAgo={task.timeAgo}
            status={task.status}
            escrowStatus={escrowDetails?.status}
          />

          {/* Gray Divider */}
          <div className="h-2 bg-muted" />

          {/* Description Section - Static White Card */}
          <TaskSection
            title="Description"
          >
            <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">
              {task.description}
            </p>
          </TaskSection>

          {/* Requirements Section - Static White Card */}
          {task.requirements && task.requirements.length > 0 && (
            <>
              <div className="h-2 bg-muted" />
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
              <div className="h-2 bg-muted" />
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
          <div className="h-2 bg-muted" />

          {/* Posted By Section - Static White Card */}
          <TaskSection
            title="Posted By"
          >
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
              <div className="h-2 bg-muted" />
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
              <div className="h-2 bg-muted" />
              <TaskSection
                title="Accepted Bid"
                icon={<CheckCircle className="h-5 w-5 text-success" />}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-success/5 border border-success/20 rounded-lg">
                    <div>
                      <p className="text-sm text-muted-foreground">Agreed Amount</p>
                      <p className="text-2xl font-bold text-foreground">R{acceptedBid.amount}</p>
                    </div>
                    <Badge className="bg-success/10 text-success border-success/20">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      Accepted
                    </Badge>
                  </div>
                  
                  {acceptedBid.message && (
                    <div className="p-3 bg-muted rounded-lg">
                      <p className="text-xs text-muted-foreground mb-1">Tasker's Message</p>
                      <p className="text-sm text-foreground italic">"{acceptedBid.message}"</p>
                    </div>
                  )}

                  {isAssignedTasker && (
                    <div className="p-3 bg-primary/5 border border-primary/20 rounded-lg">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Platform fee ({platformFeePercent}%)</span>
                        <span className="text-muted-foreground">-R{(acceptedBid.amount * platformFeePercent / 100).toFixed(2)}</span>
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

          {/* Gray Divider at end */}
          <div className="h-2 bg-muted" />

          {/* Become Tasker Invite */}
          {shouldShowBecomeTaskerInvite && (
            <div className="bg-card px-4 py-6">
              <BecomeTaskerInvite />
            </div>
          )}
        </main>

        {/* Sticky Bottom Bar */}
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
          onAmendment={() => {}}
          onDispute={() => {}}
          isSubmitting={false}
        />

        {/* Bid Dialog */}
        {isMobile ? (
          <Drawer open={isBidDialogOpen} onOpenChange={setIsBidDialogOpen}>
            <DrawerContent className="h-[95vh]">
              <DrawerHeader className="px-6">
                <DrawerTitle>Submit Your Bid</DrawerTitle>
                <DrawerDescription>Provide your best offer for this task</DrawerDescription>
              </DrawerHeader>
              <BidSubmissionForm
                taskId={task.id}
                taskBudget={task.budget}
                taskTitle={task.title}
                taskLocation={task.location}
                onSuccess={() => setIsBidDialogOpen(false)}
                onClose={() => setIsBidDialogOpen(false)}
                isMobile={true}
              />
            </DrawerContent>
          </Drawer>
        ) : (
          <Dialog open={isBidDialogOpen} onOpenChange={setIsBidDialogOpen}>
            <DialogContent className="max-w-2xl max-h-[90vh]">
              <DialogHeader>
                <DialogTitle>Submit Your Bid</DialogTitle>
                <DialogDescription>Provide your best offer for this task</DialogDescription>
              </DialogHeader>
              <BidSubmissionForm
                taskId={task.id}
                taskBudget={task.budget}
                taskTitle={task.title}
                taskLocation={task.location}
                onSuccess={() => setIsBidDialogOpen(false)}
                onClose={() => setIsBidDialogOpen(false)}
                isMobile={false}
              />
            </DialogContent>
          </Dialog>
        )}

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
                        <TaskBidsPreview
                          bids={[bid]}
                          totalBidCount={1}
                          onBidClick={() => navigate(`/bid/${bid.id}?taskId=${task.id}`)}
                        />
                        {bid.status === "pending" && (
                          <div className="flex gap-2 mt-3">
                            <Button
                              className="flex-1"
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
                              onClick={(e) => {
                                e.stopPropagation();
                                updateBidStatus.mutate({ bidId: bid.id, status: "rejected" });
                              }}
                              disabled={processingBid}
                            >
                              Decline
                            </Button>
                          </div>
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
                        <TaskBidsPreview
                          bids={[bid]}
                          totalBidCount={1}
                          onBidClick={() => navigate(`/bid/${bid.id}?taskId=${task.id}`)}
                        />
                        {bid.status === "pending" && (
                          <div className="flex gap-2 mt-3">
                            <Button
                              className="flex-1"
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
                              onClick={(e) => {
                                e.stopPropagation();
                                updateBidStatus.mutate({ bidId: bid.id, status: "rejected" });
                              }}
                              disabled={processingBid}
                            >
                              Decline
                            </Button>
                          </div>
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

        {/* Loading Overlay */}
        <LoadingOverlay
          isOpen={processingBid || completeTask.isPending || requestCompletion.isPending || cancelTask.isPending}
          message={loadingMessage}
        />
      </div>
    </>
  );
};
