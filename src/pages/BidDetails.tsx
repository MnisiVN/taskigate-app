import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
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
import { ArrowLeft, Star, Clock, CheckCircle2, MessageCircle, ImageIcon, AlertCircle, Shield, Award, Calendar, CheckCircle, User, FileText, Briefcase, CreditCard, ClipboardList, ChevronLeft, ChevronRight, LayoutGrid, AlertTriangle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useState, useCallback, useEffect } from "react";
import useEmblaCarousel from "embla-carousel-react";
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
import { getEffectivePlatformFeePercent, getTierInfo, type TierRequirements } from "@/lib/tierUtils";
import { getCategoryIcon } from "@/lib/iconMapping";
import { ResponsiveShell } from "@/components/layout/ResponsiveShell";
import { isSafeImageUrl } from "@/lib/urlValidation";

// Portfolio Carousel Component
const PortfolioCarousel = ({ photos, onPhotoClick, onOpenGrid }: { photos: string[]; onPhotoClick: (index: number) => void; onOpenGrid?: () => void }) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);
  
  const [emblaRef, emblaApi] = useEmblaCarousel({ 
    loop: false,
    align: "start",
  });

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
    setCanScrollPrev(emblaApi.canScrollPrev());
    setCanScrollNext(emblaApi.canScrollNext());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on("select", onSelect);
    emblaApi.on("reInit", onSelect);
    return () => {
      emblaApi.off("select", onSelect);
      emblaApi.off("reInit", onSelect);
    };
  }, [emblaApi, onSelect]);

  const scrollPrev = useCallback(() => {
    if (emblaApi) emblaApi.scrollPrev();
  }, [emblaApi]);

  const scrollNext = useCallback(() => {
    if (emblaApi) emblaApi.scrollNext();
  }, [emblaApi]);

  return (
    <div className="relative w-full bg-muted/30">
      {/* Carousel */}
      <div className="overflow-hidden" ref={emblaRef}>
        <div className="flex">
          {photos.map((photo, index) => (
            <div 
              key={index} 
              className="flex-[0_0_100%] min-w-0 cursor-pointer"
              onClick={() => onPhotoClick(index)}
            >
              <div className="aspect-[4/3] w-full">
                {isSafeImageUrl(photo) ? (
                  <img
                    src={photo}
                    alt={`Portfolio photo ${index + 1}`}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full bg-destructive/10 flex items-center justify-center">
                    <AlertTriangle className="h-8 w-8 text-destructive" />
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Left Arrow */}
      {photos.length > 1 && canScrollPrev && (
        <button
          onClick={(e) => { e.stopPropagation(); scrollPrev(); }}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-white drop-shadow-lg hover:scale-110 transition-transform"
          aria-label="Previous image"
        >
          <ChevronLeft className="w-8 h-8" />
        </button>
      )}

      {/* Right Arrow */}
      {photos.length > 1 && canScrollNext && (
        <button
          onClick={(e) => { e.stopPropagation(); scrollNext(); }}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-white drop-shadow-lg hover:scale-110 transition-transform"
          aria-label="Next image"
        >
          <ChevronRight className="w-8 h-8" />
        </button>
      )}

      {/* Image Count Label - Bottom Left */}
      {photos.length > 1 && (
        <div className="absolute bottom-3 left-3 bg-black/60 backdrop-blur-sm text-white text-sm font-medium px-2.5 py-1 rounded">
          {selectedIndex + 1} / {photos.length}
        </div>
      )}

      {/* Grid Button - Bottom Right */}
      {photos.length > 1 && onOpenGrid && (
        <button
          onClick={(e) => { e.stopPropagation(); onOpenGrid(); }}
          className="absolute bottom-3 right-3 text-white drop-shadow-lg hover:scale-110 transition-transform"
          aria-label="View as grid"
        >
          <LayoutGrid className="w-6 h-6" />
        </button>
      )}
    </div>
  );
};
export default function BidDetails() {
  const { bidId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const isMobile = useIsMobile();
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
            .select('first_name, last_name, avatar_url, rating, total_reviews, kyc_status')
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
        .select('first_name, last_name, avatar_url, rating, total_reviews, kyc_status')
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
            title: "Bid Accepted",
            description: "Bid accepted, but couldn't load payment page. Redirecting to task...",
            variant: "default",
          });
          navigate(`/tasks/${taskId}`);
          return;
        }
      }
      
      toast({
        title: "Bid Accepted",
        description: "You've successfully accepted this bid. Please proceed to payment.",
      });
      navigate(`/tasks/${taskId}`);
    } catch (error: any) {
      console.error('Error accepting bid:', error);
      const backendError = error?.message || error?.error;
      const backendMessage = error?.context?.body?.message || error?.context?.body?.error;
      
      let title = "Failed to Accept Bid";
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
              <h1 className="text-base font-semibold">Bid Not Found</h1>
            </div>
          </div>
          <div className="p-4">
            <div className="bg-white dark:bg-card rounded-xl p-6 text-center">
              <p className="text-muted-foreground">Bid not found</p>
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

  // Desktop sidebar content (pricing, actions, tasker)
  const SidebarContent = () => (
    <div className="space-y-4">
      {/* Status Banner */}
      {bid.status === 'accepted' && (
        <div className="bg-success/10 border border-success/20 rounded-2xl px-4 py-3">
          <div className="flex items-center gap-2">
            <CheckCircle className="h-4 w-4 text-success flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-success">Bid Accepted</p>
              {isTasker && (
                <p className="text-xs text-muted-foreground mt-0.5">
                  You'll earn R{taskerEarnings.toFixed(0)} after {platformFeePercent}% platform fee
                </p>
              )}
            </div>
          </div>
        </div>
      )}
      
      {bid.status === 'pending' && (
        <div className="bg-primary/10 border border-primary/20 rounded-2xl px-4 py-3">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-primary flex-shrink-0" />
            <p className="text-sm text-muted-foreground">Bid submitted and awaiting review</p>
          </div>
        </div>
      )}

      {bid.status === 'rejected' && (
        <div className="bg-destructive/10 border border-destructive/20 rounded-2xl px-4 py-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-destructive flex-shrink-0" />
            <p className="text-sm text-muted-foreground">This bid was declined</p>
          </div>
        </div>
      )}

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
          <div className="border-t border-border pt-4 space-y-3">
            <Button
              onClick={handleAcceptBid}
              className="w-full h-12 text-base font-semibold rounded-full"
            >
              <CheckCircle className="h-5 w-5 mr-2 flex-shrink-0" />
              Accept & Pay R{bid.amount}
            </Button>
            {taskId && (
              <Button
                variant="outline"
                onClick={() => setIsMessageSheetOpen(true)}
                className="w-full h-10 rounded-full"
              >
                <MessageCircle className="h-5 w-5 mr-2" />
                Message {taskerName}
              </Button>
            )}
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
        
        <div className="px-4 py-4">
          <div className="flex items-start gap-3">
            <div className="relative shrink-0">
              <Avatar className="h-12 w-12 border-2 border-background shadow-sm">
                <AvatarImage src={bid.profiles?.avatar_url || ""} />
                <AvatarFallback className="text-sm">
                  {bid.profiles?.first_name?.[0]}{bid.profiles?.last_name?.[0]}
                </AvatarFallback>
              </Avatar>
              {bid.profiles?.kyc_status === "verified" && (
                <div className="absolute -bottom-0.5 -right-0.5 bg-primary rounded-full p-0.5">
                  <CheckCircle className="h-3 w-3 text-white" />
                </div>
              )}
            </div>
            
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-foreground">{taskerName}</p>
              <div className="flex items-center gap-2 mt-0.5">
                {(taskerLiveRating?.totalReviews ?? 0) > 0 ? (
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Star className="h-3 w-3 text-warning fill-warning" />
                    <span className="font-medium">{taskerLiveRating?.rating?.toFixed(1) ?? '0.0'}</span>
                    <span className="text-muted-foreground/60">({taskerLiveRating?.totalReviews ?? 0})</span>
                  </div>
                ) : (
                  <span className="text-xs text-muted-foreground">New tasker</span>
                )}
              </div>
            </div>
          </div>
          
          {/* Badges */}
          <div className="flex flex-wrap gap-1.5 mt-3">
            {bid.profiles?.kyc_status === 'verified' && (
              <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-5 rounded-full bg-primary/10 text-primary border-primary/20">
                <CheckCircle className="h-2.5 w-2.5 mr-0.5" />
                Verified
              </Badge>
            )}
            {(taskerLiveRating?.totalReviews ?? 0) > 50 && (
              <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-5 rounded-full bg-warning/10 text-warning border-warning/20">
                <Award className="h-2.5 w-2.5 mr-0.5" />
                Top Rated
              </Badge>
            )}
            {(taskerLiveRating?.totalReviews ?? 0) > 0 && (
              <Badge variant="secondary" className="text-[9px] px-1.5 py-0 h-5 rounded-full">
                {taskerLiveRating?.totalReviews} reviews
              </Badge>
            )}
          </div>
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
        <div className="bg-card border-b border-border sticky top-0 z-50 lg:hidden">
          <div className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate(-1)}
                className="shrink-0 h-9 w-9"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <h1 className="text-base font-semibold">Bid Details</h1>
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

        {/* Desktop Header */}
        <div className="hidden lg:block bg-card border-b border-border">
          <div className="max-w-7xl mx-auto px-6 py-4">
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
                <h1 className="text-xl font-bold">Bid Details</h1>
                <p className="text-sm text-muted-foreground">{bid.tasks?.title}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Desktop 2-column layout */}
        <div className="hidden lg:flex flex-1 gap-6 px-6 py-6">
          {/* Main Content */}
          <main className="flex-1 min-w-0 space-y-4">
            {/* Task Info Card */}
                <div className="bg-white dark:bg-card rounded-2xl border border-border p-6">
                  <h2 className="text-lg font-bold text-foreground">{bid.tasks?.title}</h2>
                  
                  {/* Subcategory */}
                  {bid.tasks?.service_subcategories && (
                    <div className="flex items-center gap-1.5 mt-2">
                      {(() => {
                        const subcategory = bid.tasks.service_subcategories as any;
                        const category = subcategory?.service_categories;
                        const CategoryIcon = getCategoryIcon(category?.icon || 'Hammer');
                        return (
                          <>
                            <div className="w-5 h-5 rounded bg-violet-500/10 flex items-center justify-center">
                              <CategoryIcon className="h-3 w-3 text-violet-600" />
                            </div>
                            <span className="text-sm text-violet-600 font-medium">
                              {subcategory?.name || 'Service'}
                            </span>
                          </>
                        );
                      })()}
                    </div>
                  )}
                  
                  <p className="text-sm text-muted-foreground mt-2 flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    Submitted {formatDistanceToNow(new Date(bid.created_at), { addSuffix: true })}
                  </p>
                </div>

                {/* Proposal Card */}
                <div className="bg-white dark:bg-card rounded-2xl border border-border">
                  <div className="flex items-center gap-3 px-6 py-4 border-b border-border">
                    <FileText className="h-4 w-4 text-primary" />
                    <span className="font-semibold text-foreground">Proposal</span>
                  </div>
                  
                  <div className="px-6 py-4">
                    {bid.message ? (
                      <p className="text-sm text-foreground leading-relaxed italic">
                        "{bid.message}"
                      </p>
                    ) : (
                      <p className="text-sm text-muted-foreground italic">
                        No proposal message provided
                      </p>
                    )}
                  </div>
                </div>

                {/* Portfolio Card */}
                <div className="bg-white dark:bg-card rounded-2xl border border-border">
                  <div className="flex items-center gap-3 px-6 py-4 border-b border-border">
                    <Briefcase className="h-4 w-4 text-primary" />
                    <span className="font-semibold text-foreground">Portfolio</span>
                    {bid.attachments && bid.attachments.length > 0 && (
                      <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-5 rounded-full ml-auto">
                        {bid.attachments.length}
                      </Badge>
                    )}
                  </div>
                  
                  <div className="px-6 py-4">
                    {bid.attachments && Array.isArray(bid.attachments) && bid.attachments.length > 0 ? (
                      <div className="grid grid-cols-3 gap-3">
                        {bid.attachments.map((photo, idx) => (
                          <div 
                            key={idx} 
                            className="aspect-square overflow-hidden cursor-pointer hover:opacity-90 transition-opacity rounded-xl"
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
                    ) : (
                      <div className="py-8 text-center">
                        <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mx-auto mb-3">
                          <ImageIcon className="h-6 w-6 text-muted-foreground" />
                        </div>
                        <p className="text-sm text-muted-foreground">No portfolio images attached</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Progress Timeline - Only for accepted bids */}
                {bid.status === 'accepted' && (
                  <div className="bg-white dark:bg-card rounded-2xl border border-border">
                    <div className="flex items-center gap-3 px-6 py-4 border-b border-border">
                      <ClipboardList className="h-4 w-4 text-primary" />
                      <span className="font-semibold text-foreground">Progress</span>
                    </div>
                    
                    <div className="px-6 py-4">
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
                    </div>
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
          {/* Status Banner */}
          {bid.status === 'accepted' && (
            <div className="bg-success/10 border-b border-success/20 px-4 py-3">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-success flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-success">Bid Accepted</p>
                  {isTasker && (
                    <p className="text-xs text-muted-foreground mt-0.5">
                      You'll earn R{taskerEarnings.toFixed(0)} after {platformFeePercent}% platform fee
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
          
          {bid.status === 'pending' && (
            <div className="bg-primary/10 border-b border-primary/20 px-4 py-3">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-primary flex-shrink-0" />
                <p className="text-sm text-muted-foreground">Bid submitted and awaiting review</p>
              </div>
            </div>
          )}

          {bid.status === 'rejected' && (
            <div className="bg-destructive/10 border-b border-destructive/20 px-4 py-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-destructive flex-shrink-0" />
                <p className="text-sm text-muted-foreground">This bid was declined</p>
              </div>
            </div>
          )}

          {/* Task & Bid Amount Section */}
          <div className="bg-white dark:bg-card">
            <div className="px-4 py-4">
              <h1 className="text-lg font-bold text-foreground">{bid.tasks?.title}</h1>
              
              {/* Subcategory with icon */}
              {bid.tasks?.service_subcategories && (
                <div className="flex items-center gap-1.5 mt-1.5">
                  {(() => {
                    const subcategory = bid.tasks.service_subcategories as any;
                    const category = subcategory?.service_categories;
                    const CategoryIcon = getCategoryIcon(category?.icon || 'Hammer');
                    return (
                      <>
                        <div className="w-4 h-4 rounded bg-violet-500/10 flex items-center justify-center">
                          <CategoryIcon className="h-2.5 w-2.5 text-violet-600" />
                        </div>
                        <span className="text-xs text-violet-600 font-medium">
                          {subcategory?.name || 'Service'}
                        </span>
                      </>
                    );
                  })()}
                </div>
              )}

              {bid.tasks?.description && (
                <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2 italic">
                  "{bid.tasks.description}"
                </p>
              )}
              
              <p className="text-xs text-muted-foreground mt-1.5 flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                Submitted {formatDistanceToNow(new Date(bid.created_at), { addSuffix: true })}
              </p>
              
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-border">
                <div>
                  <p className="text-xs text-muted-foreground">Task Budget</p>
                  <p className="text-sm font-medium text-foreground">R{bid.tasks?.budget || 0}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">Bid Amount</p>
                  <p className={cn(
                    "text-xl font-bold",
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
                    Estimated completion: <span className="font-medium text-foreground">{bid.eta_days} days</span>
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Divider */}
          <div className="h-2 bg-background" />

          {/* Tasker Profile Section */}
          <div className="bg-white dark:bg-card">
            <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
              <span className="font-semibold text-foreground">Tasker</span>
            </div>
            
            <div className="px-4 py-4">
              <div className="flex items-start gap-3">
                <div className="relative shrink-0">
                  <Avatar className="h-12 w-12 border-2 border-background shadow-sm">
                    <AvatarImage src={bid.profiles?.avatar_url || ""} />
                    <AvatarFallback className="text-sm">
                      {bid.profiles?.first_name?.[0]}{bid.profiles?.last_name?.[0]}
                    </AvatarFallback>
                  </Avatar>
                  {bid.profiles?.kyc_status === "verified" && (
                    <div className="absolute -bottom-0.5 -right-0.5 bg-primary rounded-full p-0.5">
                      <CheckCircle className="h-3 w-3 text-white" />
                    </div>
                  )}
                </div>
                
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-foreground">{taskerName}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    {(taskerLiveRating?.totalReviews ?? 0) > 0 ? (
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Star className="h-3 w-3 text-warning fill-warning" />
                        <span className="font-medium">{taskerLiveRating?.rating?.toFixed(1) ?? '0.0'}</span>
                        <span className="text-muted-foreground/60">({taskerLiveRating?.totalReviews ?? 0})</span>
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">New tasker</span>
                    )}
                  </div>
                </div>
              </div>
              
              {/* Badges */}
              <div className="flex flex-wrap gap-1.5 mt-3">
                {bid.profiles?.kyc_status === 'verified' && (
                  <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-5 rounded-full bg-primary/10 text-primary border-primary/20">
                    <CheckCircle className="h-2.5 w-2.5 mr-0.5" />
                    Verified
                  </Badge>
                )}
                {(taskerLiveRating?.totalReviews ?? 0) > 50 && (
                  <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-5 rounded-full bg-warning/10 text-warning border-warning/20">
                    <Award className="h-2.5 w-2.5 mr-0.5" />
                    Top Rated
                  </Badge>
                )}
                {(taskerLiveRating?.totalReviews ?? 0) > 0 && (
                  <Badge variant="secondary" className="text-[9px] px-1.5 py-0 h-5 rounded-full">
                    {taskerLiveRating?.totalReviews} reviews
                  </Badge>
                )}
              </div>
            </div>
          </div>

          {/* Divider */}
          <div className="h-2 bg-background" />

          {/* Proposal Section */}
          <div className="bg-white dark:bg-card">
            <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
              <span className="font-semibold text-foreground">Proposal</span>
            </div>
            
            <div className="px-4 py-4">
              {bid.message ? (
                <p className="text-sm text-foreground leading-relaxed italic">
                  "{bid.message}"
                </p>
              ) : (
                <p className="text-sm text-muted-foreground italic">
                  No proposal message provided
                </p>
              )}
            </div>
          </div>

          {/* Portfolio Section - Only render if there are attachments */}
          {bid.attachments && Array.isArray(bid.attachments) && bid.attachments.length > 0 && (
            <>
              {/* Divider */}
              <div className="h-2 bg-background" />

              <div className="bg-white dark:bg-card">
                <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
                  <span className="font-semibold text-foreground">Portfolio</span>
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-5 rounded-full ml-auto">
                    {bid.attachments.length}
                  </Badge>
                </div>
                
                <div className="px-4 py-4">
                  <div className="grid grid-cols-3 gap-3">
                    {bid.attachments.map((photo, idx) => (
                      <div 
                        key={idx} 
                        className="aspect-square overflow-hidden cursor-pointer hover:opacity-90 transition-opacity rounded-xl"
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
                </div>
              </div>
            </>
          )}

          {/* Payment Info Section - Only for accepted bids */}
          {bid.status === 'accepted' && (
            <>
              <div className="h-2 bg-background" />
              
              <div className="bg-white dark:bg-card">
                <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
                  <CreditCard className="h-4 w-4 text-primary" />
                  <span className="font-semibold text-foreground">Payment</span>
                </div>
                
                <div className="px-4 py-4 space-y-3">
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
              </div>
            </>
          )}

          {/* Progress Timeline - Only for accepted bids */}
          {bid.status === 'accepted' && (
            <>
              <div className="h-2 bg-background" />
              
              <div className="bg-white dark:bg-card">
                <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
                  <ClipboardList className="h-4 w-4 text-primary" />
                  <span className="font-semibold text-foreground">Progress</span>
                </div>
                
                <div className="px-4 py-4">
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
                </div>
              </div>
            </>
          )}
        </div>

        {/* Mobile Bottom Action Bar */}
        {canAcceptBid && !(updateBidStatus.isPending || isProcessing) && (
          <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-card border-t border-border px-4 py-3 z-40 safe-area-bottom">
            <div className="max-w-2xl mx-auto space-y-2">
              <div className="flex gap-2">
                {taskId && (
                  <Button
                    variant="outline"
                    onClick={() => setIsMessageSheetOpen(true)}
                    className="h-11 flex-1 rounded-full"
                  >
                    <MessageCircle className="h-5 w-5 mr-2" />
                    Message {taskerName}
                  </Button>
                )}
                <Button
                  size="lg"
                  onClick={handleAcceptBid}
                  className="flex-1 min-w-0 h-11 rounded-full"
                >
                  <CheckCircle className="h-4 w-4 mr-2 flex-shrink-0" />
                  <span className="truncate">Accept & Pay R{bid.amount}</span>
                </Button>
              </div>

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
