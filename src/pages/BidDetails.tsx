import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { LoadingOverlay } from "@/components/ui/loading-overlay";
import { BidDetailsSkeleton } from "@/components/BidDetailsSkeleton";
import { TaskMessageThread } from "@/components/TaskMessageThread";
import { FullscreenPhotoGallery } from "@/components/FullscreenPhotoGallery";
import { TaskSection } from "@/components/task-details-revamped/TaskSection";
import { TaskClientCard } from "@/components/task-details-revamped/TaskClientCard";
import { ArrowLeft, Star, Clock, CheckCircle2, MessageCircle, ImageIcon, AlertCircle, Shield, Award, Calendar, CheckCircle, User, FileText, Briefcase, CreditCard, ClipboardList, Tag, AlertTriangle, MapPin, TrendingUp, Zap } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { calculateBidScore, getBadgeInfo, type BidBadge } from "@/lib/bidBadges";
import { useState, useMemo } from "react";
import { cn, formatName } from "@/lib/utils";
import { useUpdateBidStatus } from "@/hooks/useBids";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { useIsMobile } from "@/hooks/use-mobile";
import { getUserFriendlyError } from "@/lib/error-messages";
import { useTradeSafe90DayEarnings } from "@/hooks/useTradeSafe90DayEarnings";
import { useLiveRatings } from "@/hooks/useLiveRatings";
import { useTaskerMetricsForTier } from "@/hooks/useTaskerMetricsForTier";
import { useEscrow } from "@/hooks/useEscrow";
import { getEffectivePlatformFeePercent, type TierRequirements } from "@/lib/tierUtils";
import { getCategoryIcon } from "@/lib/iconMapping";
import { ResponsiveShell } from "@/components/layout/ResponsiveShell";
import { isSafeImageUrl } from "@/lib/urlValidation";
import { useScrollDirection } from "@/hooks/useScrollDirection";

export default function BidDetails() {
  const { bidId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const isMobile = useIsMobile();
  const isBottomBarVisible = useScrollDirection();
  const [isPhotoGalleryOpen, setIsPhotoGalleryOpen] = useState(false);
  const [photoGalleryInitialIndex, setPhotoGalleryInitialIndex] = useState(0);
  const [photoGalleryInitialView, setPhotoGalleryInitialView] = useState<"fullscreen" | "grid">("fullscreen");
  const [isProcessing, setIsProcessing] = useState(false);
  const [isMessageSheetOpen, setIsMessageSheetOpen] = useState(false);
  const updateBidStatus = useUpdateBidStatus();
  const [searchParams] = useSearchParams();
  const taskId = searchParams.get('taskId');

  const { data: bid, isLoading, error } = useQuery({
    queryKey: ['bid', bidId, taskId],
    queryFn: async () => {
      if (!bidId) throw new Error('Missing bid id');

      // Prefer RPC (bypasses RLS) when taskId is provided
      if (taskId) {
        const { data: bidsRpc, error: rpcError } = await supabase.rpc('get_task_bids', {
          task_uuid: taskId,
        });
        if (rpcError) throw rpcError;
        const match = (bidsRpc || []).find((b: any) => b.id === bidId);
        if (!match) throw new Error('Bid not found for this task');

        // Ensure profile data exists; if not, fetch
        let profile = (match as any).profiles;
        if (!profile) {
          const { data: prof } = await supabase
            .from('profiles')
            .select('first_name, last_name, avatar_url, rating, total_reviews, kyc_status, location, created_at')
            .eq('user_id', match.tasker_id)
            .maybeSingle();
          profile = prof || null;
        }

        // Fetch task with category info
        const { data: taskData } = await supabase
          .from('tasks')
          .select(`
            id, title, description, client_id, status, budget, category_slug,
            service_subcategories:category_slug (
              name,
              service_categories:category_id (
                name,
                icon
              )
            )
          `)
          .eq('id', match.task_id)
          .maybeSingle();

        return { 
          ...match, 
          attachments: await (async () => {
            const raw = (match as any).attachments;
            if (!raw || !Array.isArray(raw) || raw.length === 0) return [];
            const validUrls = raw.filter((u: string) => u && u.trim() !== '');
            const results = validUrls.map((url: string) => {
              if (url.startsWith('http')) return url;
              return supabase.storage.from('bid-attachments').getPublicUrl(url).data.publicUrl;
            });
            return results;
          })(),
          profiles: profile, 
          tasks: taskData 
        };
      }

      // Fallback to direct select (subject to RLS)
      const { data: bidData, error: bidError } = await supabase
        .from('bids')
        .select('*')
        .eq('id', bidId)
        .maybeSingle();
      if (bidError) throw bidError;
      if (!bidData) throw new Error('Bid not found');

      const { data: profile } = await supabase
        .from('profiles')
        .select('first_name, last_name, avatar_url, rating, total_reviews, kyc_status, location, created_at')
        .eq('user_id', bidData.tasker_id)
        .maybeSingle();

      const { data: taskData } = await supabase
        .from('tasks')
        .select(`
          id, title, description, client_id, status, budget, category_slug,
          service_subcategories:category_slug (
            name,
            service_categories:category_id (
              name,
              icon
            )
          )
        `)
        .eq('id', bidData.task_id)
        .maybeSingle();

      return { 
        ...bidData, 
        attachments: await (async () => {
          const raw = (bidData as any).attachments;
          if (!raw || !Array.isArray(raw) || raw.length === 0) return [];
          const validUrls = raw.filter((u: string) => u && u.trim() !== '');
          const results = validUrls.map((url: string) => {
            if (url.startsWith('http')) return url;
            return supabase.storage.from('bid-attachments').getPublicUrl(url).data.publicUrl;
          });
          return results;
        })(),
        profiles: profile, 
        tasks: taskData 
      };
    },
    enabled: !!bidId,
    staleTime: 3 * 60 * 1000, // 3 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    placeholderData: keepPreviousData,
  });

  const handleAcceptBid = async () => {
    if (!bidId) return;

    setIsProcessing(true);
    try {
      const result = await updateBidStatus.mutateAsync({ bidId, status: 'accepted', platformFeePercent });
      
      if ((result as any)?.data?.tradeSafeId) {
        try {
          const { data, error } = await supabase.functions.invoke('get-checkout-link', {
            body: { tradeSafeId: (result as any).data.tradeSafeId }
          });

          if (error) throw error;
          if (data?.checkoutUrl) {
            window.location.href = data.checkoutUrl;
            return;
          }
        } catch (checkoutError) {
          console.error('Error fetching checkout link:', checkoutError);
          toast({
            title: "Offer Accepted",
            description: "Offer accepted, but couldn't load payment page. Redirecting to task...",
            variant: "default",
          });
          navigate(`/tasks/${taskId}`);
          return;
        }
      }
      
      toast({
        title: "Offer Accepted",
        description: "You've successfully accepted this offer. Please proceed to payment.",
      });
      navigate(`/tasks/${taskId}`);
    } catch (error: any) {
      console.error('Error accepting offer:', error);
      const backendError = error?.message || error?.error;
      const backendMessage = error?.context?.body?.message || error?.context?.body?.error;
      
      let title = "Failed to Accept Offer";
      let description = "An unexpected error occurred. Please try again.";
      
      if (backendMessage) {
        if (error?.context?.body?.error && error?.context?.body?.message) {
          title = error.context.body.error;
          description = error.context.body.message;
        } else {
          description = backendMessage;
        }
      } else if (backendError) {
        description = backendError;
      } else {
        const friendlyError = getUserFriendlyError(error, 'bid');
        title = friendlyError.title;
        description = friendlyError.description;
      }
      
      toast({ title, description, variant: "destructive" });
      setIsProcessing(false);
    }
  };

  const isTaskOwner = bid?.tasks?.client_id === user?.id;
  const canAcceptBid = isTaskOwner && bid?.status === 'pending' && bid?.tasks?.status === 'open';
  const isTasker = bid?.tasker_id === user?.id;
  
  // Fetch tasker's 90-day earnings and metrics for tier-based fee calculation (used before acceptance)
  const { data: tasker90DayEarnings = 0 } = useTradeSafe90DayEarnings(bid?.tasker_id);
  const { data: taskerMetrics } = useTaskerMetricsForTier(bid?.tasker_id);
  
  // Fetch live ratings from reviews table
  const { data: liveRatings } = useLiveRatings(bid?.tasker_id ? [bid.tasker_id] : []);
  const taskerLiveRating = bid?.tasker_id ? liveRatings?.[bid.tasker_id] : null;
  
  // Fetch escrow to get stored platform fee after acceptance
  const { escrow } = useEscrow(bid?.tasks?.id);
  
  // Build requirements for effective tier calculation (fallback for pre-acceptance or legacy escrows)
  const taskerRequirements: TierRequirements = {
    earnings90Days: tasker90DayEarnings,
    completionRate: taskerMetrics?.completionRate ?? 100,
    rating: taskerMetrics?.rating ?? 5.0,
    strikes: taskerMetrics?.strikes ?? 0,
  };
  
  // Calculate platform fee: use stored fee from escrow if available (post-acceptance), otherwise calculate from tier
  const calculatedFeePercent = getEffectivePlatformFeePercent(taskerRequirements);
  const storedFeePercent = escrow?.platform_fee_percent;
  // After bid acceptance, use stored fee; before acceptance or for legacy escrows without stored fee, use calculated
  const platformFeePercent = storedFeePercent != null ? storedFeePercent : calculatedFeePercent;
  
  const platformFee = bid?.amount ? bid.amount * (platformFeePercent / 100) : 0;
  const taskerEarnings = bid?.amount ? bid.amount - platformFee : 0;

  const taskerName = formatName(bid?.profiles?.first_name, bid?.profiles?.last_name);

  // Calculate bid badges (use single-bid array since we don't have other bids in detail view)
  const bidBadges = useMemo(() => {
    if (!bid) return [];
    // We calculate with single bid - best-price won't apply, but other badges will
    const { badges } = calculateBidScore(bid, [bid]);
    return badges;
  }, [bid]);

  const getBadgeIcon = (iconName: string) => {
    switch (iconName) {
      case "Star":
        return Star;
      case "Award":
        return Award;
      case "TrendingUp":
        return TrendingUp;
      case "Zap":
        return Zap;
      case "CheckCircle":
        return CheckCircle;
      default:
        return CheckCircle;
    }
  };

  if (isLoading) {
    return (
      <ResponsiveShell hideBottomNav>
        <BidDetailsSkeleton 
          onBack={() => taskId ? navigate(`/tasks/${taskId}`) : navigate(-1)}
        />
      </ResponsiveShell>
    );
  }

  if (error || !bid) {
    return (
      <ResponsiveShell hideBottomNav>
        <div className="min-h-screen bg-background">
          <div className="bg-card border-b border-border sticky top-0 z-50 lg:rounded-2xl lg:border lg:mt-4 lg:mx-4">
            <div className="flex items-center gap-3 px-4 py-3">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => taskId ? navigate(`/tasks/${taskId}`) : navigate(-1)}
                className="shrink-0 h-9 w-9"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <h1 className="text-base font-semibold">Offer Not Found</h1>
            </div>
          </div>
          <div className="p-4">
            <div className="bg-white dark:bg-card rounded-xl p-6 text-center">
              <p className="text-muted-foreground">Offer not found</p>
              {error && (
                <p className="text-xs text-destructive mt-2">
                  {error instanceof Error ? error.message : 'An error occurred'}
                </p>
              )}
            </div>
          </div>
        </div>
      </ResponsiveShell>
    );
  }

  // Get subcategory and category info
  const subcategory = bid.tasks?.service_subcategories as any;
  const category = subcategory?.service_categories;
  const CategoryIcon = getCategoryIcon(category?.icon || 'Hammer');

  // Status Banner Component (matches TaskStatusBanner pattern)
  const StatusBanner = () => {
    const getStatusConfig = () => {
      if (bid.status === 'accepted') {
        return {
          dotColor: "bg-success",
          textColor: "text-success",
          title: "Offer Accepted",
          subtitle: isTasker ? (
            <>
              <Shield className="h-3 w-3 flex-shrink-0 mt-0.5 text-success" />
              <span>You'll earn R{taskerEarnings.toFixed(0)} after {platformFeePercent}% platform fee — Payment secured in escrow.</span>
            </>
          ) : (
            <>
              <Shield className="h-3 w-3 flex-shrink-0 mt-0.5 text-success" />
              <span>You've accepted this offer. Complete payment to start the task — funds are protected in escrow.</span>
            </>
          )
        };
      }
      
      if (bid.status === 'pending') {
        return {
          dotColor: "bg-blue-500",
          textColor: "text-blue-600 dark:text-blue-400",
          title: "Offer Pending Review",
          subtitle: isTasker ? (
            <>
              <Clock className="h-3 w-3 flex-shrink-0 mt-0.5" />
              <span>Your offer has been submitted — The client is reviewing your proposal and will respond soon.</span>
            </>
          ) : (
            <>
              <span>Review this offer and accept to proceed — You can also message the tasker for more details.</span>
            </>
          )
        };
      }

      if (bid.status === 'rejected') {
        return {
          dotColor: "bg-muted-foreground",
          textColor: "text-muted-foreground",
          title: "Offer Declined",
          subtitle: (
            <>
              <AlertCircle className="h-3 w-3 flex-shrink-0 mt-0.5" />
              <span>This offer was not accepted by the client. You can submit offers on other available tasks.</span>
            </>
          )
        };
      }

      if (bid.status === 'withdrawn') {
        return {
          dotColor: "bg-muted-foreground",
          textColor: "text-muted-foreground",
          title: "Offer Withdrawn",
          subtitle: (
            <>
              <AlertCircle className="h-3 w-3 flex-shrink-0 mt-0.5" />
              <span>This offer has been withdrawn and is no longer active.</span>
            </>
          )
        };
      }

      return null;
    };

    const config = getStatusConfig();
    if (!config) return null;

    return (
      <div>
        <div className="flex items-center space-x-2">
          <div className={`w-2 h-2 ${config.dotColor} rounded-full animate-pulse`} />
          <span className={`text-sm font-bold ${config.textColor}`}>{config.title}</span>
        </div>
        {config.subtitle && (
          <div className="mt-1 text-xs text-muted-foreground flex items-start space-x-2">
            {config.subtitle}
          </div>
        )}
      </div>
    );
  };

  // Title Section Component (matches TaskTitleSection pattern)
  const BidTitleSection = () => (
    <div>
      {/* Task Title */}
      <h1 className="text-lg font-bold text-foreground leading-tight">
        {bid.tasks?.title}
      </h1>
      
      {/* Category Link */}
      {subcategory?.name && (
        <button 
          onClick={() => navigate(`/categories/${bid.tasks?.category_slug}`)}
          className="mt-1 text-sm font-medium text-primary hover:underline flex items-center gap-1"
        >
          <Tag className="h-3 w-3" />
          {subcategory.name}
        </button>
      )}

      {/* Stats Row */}
      <div className="flex items-end justify-between text-sm mt-3 p-3 bg-muted/50 rounded-xl">
        {/* Left Column - Submitted Time */}
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1 text-muted-foreground">
            <Calendar className="h-4 w-4" />
            <span className="text-sm">Submitted {formatDistanceToNow(new Date(bid.created_at), { addSuffix: true })}</span>
          </div>
          {bid.eta_days && (
            <div className="flex items-center gap-1 text-muted-foreground">
              <Clock className="h-4 w-4" />
              <span className="text-sm">{bid.eta_days} day delivery</span>
            </div>
          )}
        </div>

        {/* Right Column - Budget vs Bid */}
        <div className="text-right">
          {bid.tasks?.budget && parseFloat(bid.amount.toString()) !== parseFloat(bid.tasks.budget.toString()) ? (
            <div className="flex flex-col items-end gap-0.5">
              <span className="text-xs text-muted-foreground line-through">R{bid.tasks.budget}</span>
              <span className={cn(
                "text-xl font-bold",
                parseFloat(bid.amount.toString()) <= parseFloat(bid.tasks.budget.toString())
                  ? "text-success"
                  : "text-warning"
              )}>R{bid.amount}</span>
              <span className="text-[10px] text-muted-foreground font-medium">Bid Amount</span>
            </div>
          ) : (
            <span className="text-xl font-bold text-foreground">R{bid.amount}</span>
          )}
        </div>
      </div>
    </div>
  );

  // Tasker Profile Card (matches TaskClientCard pattern)
  const TaskerProfileCard = () => (
    <div className="bg-gradient-to-r from-primary/5 to-primary/10 rounded-xl p-3 md:p-4 border border-primary/20">
      <div 
        className="flex items-center space-x-3 cursor-pointer"
        onClick={() => navigate(`/taskers/${bid.tasker_id}`)}
      >
        <div className="relative">
          <Avatar className="w-12 h-12 md:w-14 md:h-14">
            <AvatarImage src={bid.profiles?.avatar_url || ''} alt={taskerName} />
            <AvatarFallback className="bg-primary/10 text-primary font-semibold">
              {bid.profiles?.first_name?.[0]}{bid.profiles?.last_name?.[0]}
            </AvatarFallback>
          </Avatar>
          {bid.profiles?.kyc_status === "verified" && (
            <div className="absolute -bottom-0.5 -right-0.5 bg-success rounded-full p-0.5">
              <CheckCircle className="h-3 w-3 text-white" />
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-base md:text-xl font-medium text-foreground">
            {taskerName}
          </p>

          {/* Rating */}
          {(taskerLiveRating?.totalReviews ?? 0) > 0 ? (
            <div className="flex items-center gap-1 text-xs md:text-sm text-muted-foreground mt-0.5">
              <Star className="h-3 w-3 md:h-4 md:w-4 text-warning fill-warning" />
              <span className="font-medium">{taskerLiveRating?.rating?.toFixed(1)}</span>
              <span>({taskerLiveRating?.totalReviews} reviews)</span>
            </div>
          ) : (
            <span className="text-xs md:text-sm text-muted-foreground">New tasker</span>
          )}
          
          {/* Location */}
          {bid.profiles?.location && (
            <div className="flex items-center gap-1 text-xs md:text-sm text-muted-foreground mt-0.5">
              <MapPin className="h-3 w-3 md:h-4 md:w-4" />
              <span>{bid.profiles.location}</span>
            </div>
          )}
        </div>
      </div>
      
      {/* Badges - use calculated badges */}
      {bidBadges.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-3">
          {bidBadges.slice(0, 4).map((badge) => {
            const info = getBadgeInfo(badge);
            if (!info) return null;
            const Icon = getBadgeIcon(info.iconName);
            return (
              <Badge
                key={badge}
                variant="outline"
                className={cn("text-[10px] px-2 py-0.5 rounded-full", info.className)}
              >
                <Icon className="h-3 w-3 mr-1" />
                {info.label}
              </Badge>
            );
          })}
        </div>
      )}
    </div>
  );

  // Desktop Sidebar Content
  const SidebarContent = () => (
    <div className="space-y-4">
      {/* Status Banner */}
      <StatusBanner />

      {/* Pricing Card */}
      <div className="bg-white dark:bg-card rounded-2xl border border-border p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Task Budget</p>
            <p className="text-sm font-medium text-foreground">R{bid.tasks?.budget || 0}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Bid Amount</p>
            <p className={cn(
              "text-2xl font-bold",
              bid.tasks?.budget && parseFloat(bid.amount.toString()) <= parseFloat(bid.tasks.budget.toString())
                ? "text-success"
                : "text-warning"
            )}>
              R{bid.amount}
            </p>
          </div>
        </div>

        {bid.eta_days && (
          <div className="flex items-center gap-2 mt-3 pt-3 border-t border-border">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">
              Estimated: <span className="font-medium text-foreground">{bid.eta_days} days</span>
            </span>
          </div>
        )}

        {/* Action Buttons */}
        {canAcceptBid && !(updateBidStatus.isPending || isProcessing) && (
          <div className="border-t border-border pt-4 mt-4 space-y-3">
            <Button
              onClick={handleAcceptBid}
              className="w-full h-12 text-base font-semibold rounded-full bg-success hover:bg-success/90 text-white"
            >
              Accept & Pay R{bid.amount}
            </Button>
            <p className="text-xs text-muted-foreground text-center flex items-center justify-center gap-1">
              <Shield className="h-3 w-3 flex-shrink-0" />
              <span>Secure escrow • Funds released after approval</span>
            </p>
          </div>
        )}
      </div>

      {/* Tasker Profile Card */}
      <div className="bg-white dark:bg-card rounded-2xl border border-border">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
          <User className="h-4 w-4 text-primary" />
          <span className="font-semibold text-foreground">Tasker</span>
        </div>
        <div className="p-4">
          <TaskerProfileCard />
        </div>
      </div>

      {/* Payment Info - Only for accepted bids */}
      {bid.status === 'accepted' && (
        <div className="bg-white dark:bg-card rounded-2xl border border-border">
          <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
            <CreditCard className="h-4 w-4 text-primary" />
            <span className="font-semibold text-foreground">Payment</span>
          </div>
          
          <div className="px-4 py-4 space-y-3">
            <div className="flex items-start gap-2">
              <CheckCircle className="h-4 w-4 text-success flex-shrink-0 mt-0.5" />
              <p className="text-sm text-muted-foreground">Funds held securely in escrow</p>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle className="h-4 w-4 text-success flex-shrink-0 mt-0.5" />
              <p className="text-sm text-muted-foreground">Payment released after approval</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <ResponsiveShell hideBottomNav>
      <LoadingOverlay 
        isOpen={updateBidStatus.isPending || isProcessing} 
        message={updateBidStatus.isPending ? "Accepting bid..." : "Preparing checkout..."} 
        className="z-[2000]"
      />
      
      <div className="min-h-screen bg-background flex flex-col">
        {/* Mobile Header */}
        <div className="bg-primary sticky top-0 z-50 lg:hidden">
          <div className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="icon"
                onClick={() => navigate(-1)}
                className="h-10 w-10 border-primary-foreground/30 bg-primary/20 text-primary-foreground hover:bg-primary/40"
              >
                <ArrowLeft className="h-6 w-6" />
              </Button>
              <h1 className="text-base font-semibold text-primary-foreground">Offer Details</h1>
            </div>
            {taskId && (
              <Button
                variant="outline"
                size="icon"
                onClick={() => setIsMessageSheetOpen(true)}
                className="h-10 w-10 border-primary-foreground/30 bg-primary/20 text-primary-foreground hover:bg-primary/40"
              >
                <MessageCircle className="h-6 w-6" />
              </Button>
            )}
          </div>
        </div>

        {/* Desktop Header */}
        <div className="hidden lg:block bg-card border-b border-border">
          <div className="max-w-7xl mx-auto px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => navigate(-1)}
                  className="shrink-0 h-9 w-9"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>
                <div>
                  <h1 className="text-xl font-bold">Offer Details</h1>
                  <p className="text-sm text-muted-foreground">{bid.tasks?.title}</p>
                </div>
              </div>
              {taskId && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setIsMessageSheetOpen(true)}
                  className="shrink-0 h-9 w-9"
                >
                  <MessageCircle className="h-5 w-5" />
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Desktop 2-column layout */}
        <div className="hidden lg:flex flex-1 max-w-7xl mx-auto w-full gap-6 px-6 py-6">
          {/* Main Content */}
          <main className="flex-1 min-w-0 space-y-4">
            {/* Task Info Card */}
            <div className="bg-white dark:bg-card rounded-2xl border border-border p-6">
              <BidTitleSection />
            </div>

            {/* Proposal Card */}
            <div className="bg-white dark:bg-card rounded-2xl border border-border">
              <TaskSection title="Proposal" icon={<FileText className="h-5 w-5" />}>
                {bid.message ? (
                  <p className="text-sm text-foreground leading-relaxed italic">
                    "{bid.message}"
                  </p>
                ) : (
                  <p className="text-sm text-muted-foreground italic">
                    No proposal message provided
                  </p>
                )}
              </TaskSection>
            </div>

            {/* Portfolio Card */}
            {bid.attachments && Array.isArray(bid.attachments) && bid.attachments.length > 0 && (
              <div className="bg-white dark:bg-card rounded-2xl border border-border">
                <TaskSection 
                  title="Portfolio" 
                  icon={<Briefcase className="h-5 w-5" />}
                  badge={
                    <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-5 rounded-full">
                      {bid.attachments.length}
                    </Badge>
                  }
                >
                  <p className="text-xs text-muted-foreground mb-2">Attached Work Samples:</p>
                  <div className="grid grid-cols-3 gap-3">
                    {bid.attachments.map((photo, idx) => (
                      <div 
                        key={idx} 
                        className="aspect-square overflow-hidden cursor-pointer hover:opacity-90 transition-opacity rounded-xl border border-border"
                        onClick={() => {
                          setPhotoGalleryInitialIndex(idx);
                          setPhotoGalleryInitialView("fullscreen");
                          setIsPhotoGalleryOpen(true);
                        }}
                      >
                        {isSafeImageUrl(photo) ? (
                          <img className="w-full h-full object-cover" src={photo} alt={`Portfolio photo ${idx + 1}`} loading="lazy" />
                        ) : (
                          <div className="w-full h-full bg-destructive/10 flex items-center justify-center">
                            <AlertTriangle className="h-6 w-6 text-destructive" />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </TaskSection>
              </div>
            )}

            {/* Progress Timeline - Only for accepted bids */}
            {bid.status === 'accepted' && (
              <div className="bg-white dark:bg-card rounded-2xl border border-border">
                <TaskSection title="Progress" icon={<ClipboardList className="h-5 w-5" />}>
                  <div className="flex items-center gap-8">
                    {/* Bid Accepted */}
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-success flex items-center justify-center">
                        <CheckCircle className="h-4 w-4 text-white" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">Bid Accepted</p>
                        <p className="text-xs text-muted-foreground">{new Date(bid.created_at).toLocaleDateString()}</p>
                      </div>
                    </div>
                    
                    <div className="h-0.5 flex-1 bg-success" />
                    
                    {/* Awaiting Payment */}
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-warning flex items-center justify-center animate-pulse">
                        <Clock className="h-4 w-4 text-white" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">Awaiting Payment</p>
                      </div>
                    </div>
                    
                    <div className="h-0.5 flex-1 bg-muted" />
                    
                    {/* In Progress */}
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                        <span className="text-sm text-muted-foreground font-medium">3</span>
                      </div>
                      <p className="text-sm text-muted-foreground">In Progress</p>
                    </div>
                    
                    <div className="h-0.5 flex-1 bg-muted" />
                    
                    {/* Completed */}
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                        <span className="text-sm text-muted-foreground font-medium">4</span>
                      </div>
                      <p className="text-sm text-muted-foreground">Complete</p>
                    </div>
                  </div>
                </TaskSection>
              </div>
            )}
          </main>

          {/* Sidebar */}
          <aside className="lg:w-80 xl:w-96 lg:flex-shrink-0">
            <div className="lg:sticky lg:top-6">
              <SidebarContent />
            </div>
          </aside>
        </div>

        {/* Mobile Layout */}
        <div className={cn(
          "lg:hidden flex-1 overflow-y-auto",
          canAcceptBid ? "pb-32" : "pb-6"
        )}>
          {/* Mobile Title & Status Section */}
          <div className="bg-white dark:bg-card px-4 py-4 space-y-4">
            <BidTitleSection />
            <div className="-mx-4 border-t border-border" />
            <StatusBanner />
          </div>

          {/* Gray Divider */}
          <div className="h-2 bg-background" />

          {/* Tasker Section */}
          <TaskSection title="Tasker">
            <TaskerProfileCard />
          </TaskSection>

          {/* Gray Divider */}
          <div className="h-2 bg-background" />

          {/* Proposal Section */}
          <TaskSection title="Proposal">
            {bid.message ? (
              <p className="text-sm text-foreground leading-relaxed italic">
                "{bid.message}"
              </p>
            ) : (
              <p className="text-sm text-muted-foreground italic">
                No proposal message provided
              </p>
            )}
          </TaskSection>

          {/* Portfolio Section */}
          {bid.attachments && Array.isArray(bid.attachments) && bid.attachments.length > 0 && (
            <>
              {/* Gray Divider */}
              <div className="h-2 bg-background" />

              <TaskSection 
                title="Portfolio" 
                badge={
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-5 rounded-full">
                    {bid.attachments.length}
                  </Badge>
                }
              >
                <p className="text-xs text-muted-foreground mb-2">Attached Work Samples:</p>
                <div className="grid grid-cols-3 gap-3">
                  {bid.attachments.map((photo, idx) => (
                    <div 
                      key={idx} 
                      className="aspect-square overflow-hidden cursor-pointer hover:opacity-90 transition-opacity rounded-xl border border-border"
                      onClick={() => {
                        setPhotoGalleryInitialIndex(idx);
                        setPhotoGalleryInitialView("fullscreen");
                        setIsPhotoGalleryOpen(true);
                      }}
                    >
                      {isSafeImageUrl(photo) ? (
                        <img className="w-full h-full object-cover" src={photo} alt={`Portfolio photo ${idx + 1}`} loading="lazy" />
                      ) : (
                        <div className="w-full h-full bg-destructive/10 flex items-center justify-center">
                          <AlertTriangle className="h-6 w-6 text-destructive" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </TaskSection>
            </>
          )}

          {/* Payment Info Section - Only for accepted bids */}
          {bid.status === 'accepted' && (
            <>
              <div className="h-2 bg-background" />
              
              <TaskSection title="Payment" icon={<CreditCard className="h-5 w-5" />}>
                <div className="space-y-3">
                  <div className="flex items-start gap-2">
                    <CheckCircle className="h-4 w-4 text-success flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-muted-foreground">Funds held securely in escrow until task completion</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle className="h-4 w-4 text-success flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-muted-foreground">Payment released only when you approve the work</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle className="h-4 w-4 text-success flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-muted-foreground">You'll be notified once the tasker begins work</p>
                  </div>
                </div>
              </TaskSection>
            </>
          )}

          {/* Progress Timeline - Only for accepted bids */}
          {bid.status === 'accepted' && (
            <>
              <div className="h-2 bg-background" />
              
              <TaskSection title="Progress" icon={<ClipboardList className="h-5 w-5" />}>
                <div className="space-y-0">
                  {/* Bid Accepted */}
                  <div className="flex items-start gap-3">
                    <div className="flex flex-col items-center">
                      <div className="w-6 h-6 rounded-full bg-success flex items-center justify-center">
                        <CheckCircle className="h-3 w-3 text-white" />
                      </div>
                      <div className="w-0.5 h-8 bg-success" />
                    </div>
                    <div className="pt-0.5">
                      <p className="text-sm font-medium text-foreground">Bid Accepted</p>
                      <p className="text-xs text-muted-foreground">{new Date(bid.created_at).toLocaleDateString()}</p>
                    </div>
                  </div>
                  
                  {/* Awaiting Payment */}
                  <div className="flex items-start gap-3">
                    <div className="flex flex-col items-center">
                      <div className="w-6 h-6 rounded-full bg-warning flex items-center justify-center animate-pulse">
                        <Clock className="h-3 w-3 text-white" />
                      </div>
                      <div className="w-0.5 h-8 bg-muted" />
                    </div>
                    <div className="pt-0.5">
                      <p className="text-sm font-medium text-foreground">Awaiting Payment</p>
                      <p className="text-xs text-muted-foreground">Complete escrow payment</p>
                    </div>
                  </div>
                  
                  {/* In Progress */}
                  <div className="flex items-start gap-3">
                    <div className="flex flex-col items-center">
                      <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center">
                        <span className="text-[10px] text-muted-foreground font-medium">3</span>
                      </div>
                      <div className="w-0.5 h-8 bg-muted" />
                    </div>
                    <div className="pt-0.5">
                      <p className="text-sm text-muted-foreground">Task in Progress</p>
                    </div>
                  </div>
                  
                  {/* Completed */}
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center">
                      <span className="text-[10px] text-muted-foreground font-medium">4</span>
                    </div>
                    <div className="pt-0.5">
                      <p className="text-sm text-muted-foreground">Completed</p>
                    </div>
                  </div>
                </div>
              </TaskSection>
            </>
          )}
        </div>

        {/* Mobile Bottom Action Bar */}
        {canAcceptBid && !(updateBidStatus.isPending || isProcessing) && (
          <div className={cn(
            "lg:hidden fixed bottom-0 left-0 right-0 bg-card border-t border-border px-4 py-3 z-40 safe-area-bottom transition-transform duration-300",
            isBottomBarVisible ? "translate-y-0" : "translate-y-full"
          )}>
            <div className="max-w-2xl mx-auto space-y-2">
              <Button
                size="lg"
                onClick={handleAcceptBid}
                className="w-full h-11 rounded-xl whitespace-nowrap bg-success hover:bg-success/90 text-white font-semibold"
              >
                Accept & Pay R{bid.amount}
              </Button>

              <p className="text-xs text-muted-foreground text-center flex items-center justify-center gap-1">
                <Shield className="h-3 w-3 flex-shrink-0" />
                <span className="truncate">Secure escrow • Funds released after approval</span>
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Fullscreen Photo Gallery */}
      {bid?.attachments && bid.attachments.length > 0 && (
        <FullscreenPhotoGallery
          open={isPhotoGalleryOpen}
          onClose={() => setIsPhotoGalleryOpen(false)}
          photos={bid.attachments}
          initialIndex={photoGalleryInitialIndex}
          initialView={photoGalleryInitialView}
        />
      )}

      {/* Message Sheet */}
      {taskId && (
        <>
          {isMobile ? (
            <Drawer open={isMessageSheetOpen} onOpenChange={setIsMessageSheetOpen}>
              <DrawerContent className="h-[90vh] h-[90dvh] max-h-[90vh] max-h-[90dvh]">
                <TaskMessageThread taskId={taskId} taskTitle={bid?.tasks?.title || "Task"} onBack={() => setIsMessageSheetOpen(false)} />
              </DrawerContent>
            </Drawer>
          ) : (
            <Dialog open={isMessageSheetOpen} onOpenChange={setIsMessageSheetOpen}>
              <DialogContent className="max-w-2xl h-[80vh] p-0 overflow-hidden flex flex-col">
                <TaskMessageThread taskId={taskId} taskTitle={bid?.tasks?.title || "Task"} onBack={() => setIsMessageSheetOpen(false)} />
              </DialogContent>
            </Dialog>
          )}
        </>
      )}
    </ResponsiveShell>
  );
}
