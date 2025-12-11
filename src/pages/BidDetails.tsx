import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { LoadingOverlay } from "@/components/ui/loading-overlay";
import { BidDetailsSkeleton } from "@/components/BidDetailsSkeleton";
import { ArrowLeft, Star, Clock, CheckCircle2, MessageSquare, ImageIcon, AlertCircle, Shield, Award, Calendar, CheckCircle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useUpdateBidStatus } from "@/hooks/useBids";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { getUserFriendlyError } from "@/lib/error-messages";
import { useTaskerTotalEarnings } from "@/hooks/useTaskerTotalEarnings";
import { getPlatformFeePercent, getTierInfo } from "@/lib/tierUtils";
import { AcceptedBidBanner } from "@/components/bid-details/AcceptedBidBanner";

const getBidStatusColor = (status: string) => {
  switch (status) {
    case 'accepted':
      return 'bg-green-500/20 text-green-700 dark:text-green-400 border-green-500/50';
    case 'rejected':
      return 'bg-red-500/20 text-red-700 dark:text-red-400 border-red-500/50';
    case 'pending':
      return 'bg-yellow-500/20 text-yellow-700 dark:text-yellow-400 border-yellow-500/50';
    default:
      return 'bg-muted';
  }
};

export default function BidDetails() {
  const { bidId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const [selectedImageUrl, setSelectedImageUrl] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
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

        // Fetch task title (may be public if open)
        const { data: taskData } = await supabase
          .from('tasks')
          .select('id, title, client_id, status, budget')
          .eq('id', match.task_id)
          .maybeSingle();

        return { 
          ...match, 
          attachments: await (async () => {
            const raw = (match as any).attachments;
            
            // Handle null/undefined/empty cases
            if (!raw || !Array.isArray(raw) || raw.length === 0) {
              return [];
            }
            
            // Filter out empty values and process URLs
            const validUrls = raw.filter((u: string) => u && u.trim() !== '');
            
            // Generate public URLs for storage paths
            const results = validUrls.map((url: string) => {
              // If already a full URL, return as-is
              if (url.startsWith('http')) {
                return url;
              }
              // Otherwise generate public URL (bucket is public)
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
        .select('id, title, client_id, status, budget')
        .eq('id', bidData.task_id)
        .maybeSingle();

      return { 
        ...bidData, 
        attachments: await (async () => {
          const raw = (bidData as any).attachments;
          
          // Handle null/undefined/empty cases
          if (!raw || !Array.isArray(raw) || raw.length === 0) {
            return [];
          }
          
          // Filter out empty values and process URLs
          const validUrls = raw.filter((u: string) => u && u.trim() !== '');
          
          // Generate public URLs for storage paths
          const results = validUrls.map((url: string) => {
            // If already a full URL, return as-is
            if (url.startsWith('http')) {
              return url;
            }
            // Otherwise generate public URL (bucket is public)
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
      const result = await updateBidStatus.mutateAsync({ bidId, status: 'accepted' });
      
      // Check if tradeSafeId is returned, then redirect to checkout
      if ((result as any)?.data?.tradeSafeId) {
        try {
          const { data, error } = await supabase.functions.invoke('get-checkout-link', {
            body: { 
              tradeSafeId: (result as any).data.tradeSafeId
            }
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
      
      // Extract backend error message if available
      const backendError = error?.message || error?.error;
      const backendMessage = error?.context?.body?.message || error?.context?.body?.error;
      
      let title = "Failed to Accept Bid";
      let description = "An unexpected error occurred. Please try again.";
      
      // Use backend error if available
      if (backendMessage) {
        // If backend provides both error and message
        if (error?.context?.body?.error && error?.context?.body?.message) {
          title = error.context.body.error;
          description = error.context.body.message;
        } else {
          description = backendMessage;
        }
      } else if (backendError) {
        description = backendError;
      } else {
        // Fallback to generic error handler
        const friendlyError = getUserFriendlyError(error, 'bid');
        title = friendlyError.title;
        description = friendlyError.description;
      }
      
      toast({
        title,
        description,
        variant: "destructive",
      });
      setIsProcessing(false);
    }
  };

  const isTaskOwner = bid?.tasks?.client_id === user?.id;
  const canAcceptBid = isTaskOwner && bid?.status === 'pending' && bid?.tasks?.status === 'open';
  const isTasker = bid?.tasker_id === user?.id;
  
  // Fetch tasker's total earnings for tier-based fee calculation
  const { data: taskerTotalEarnings = 0 } = useTaskerTotalEarnings(bid?.tasker_id);
  const platformFeePercent = getPlatformFeePercent(taskerTotalEarnings);
  const tierInfo = getTierInfo(taskerTotalEarnings);
  
  // Calculate tasker earnings
  const platformFee = bid?.amount ? bid.amount * (platformFeePercent / 100) : 0;
  const taskerEarnings = bid?.amount ? bid.amount - platformFee : 0;

  if (isLoading) {
    return (
      <BidDetailsSkeleton 
        onBack={() => taskId ? navigate(`/tasks/${taskId}`) : navigate(-1)}
      />
    );
  }

  if (error || !bid) {
    return (
      <div className="min-h-screen bg-background">
        {/* Sticky Header - Mobile */}
        <div className="md:hidden bg-primary backdrop-blur-sm border-b border-primary-foreground/20 sticky top-0 z-[1000]">
          <div className="flex items-center gap-3 p-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => taskId ? navigate(`/tasks/${taskId}`) : navigate(-1)}
              className="shrink-0 h-9 w-9 text-primary-foreground hover:bg-primary-foreground/10"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-base font-semibold text-primary-foreground">
              Bid Not Found
            </h1>
          </div>
        </div>

        {/* Desktop Back Button */}
      <div className="hidden md:block container mx-auto px-[9px] pt-4">
        <Button
          variant="ghost"
          onClick={() => taskId ? navigate(`/tasks/${taskId}`) : navigate(-1)}
          className="mb-6"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
      </div>

        <div className="container mx-auto px-[9px] pb-4 pt-4 md:pt-0">
          <Card className="p-6 text-center">
            <p className="text-muted-foreground">Bid not found</p>
            {error && (
              <p className="text-xs text-destructive mt-2">
                {error instanceof Error ? error.message : 'An error occurred'}
              </p>
            )}
          </Card>
        </div>
      </div>
    );
  }

  return (
    <>
      <LoadingOverlay 
        isOpen={updateBidStatus.isPending || isProcessing} 
        message={updateBidStatus.isPending ? "Accepting bid..." : "Preparing checkout..."} 
        className="z-[2000]"
      />
      
      <div className="min-h-screen bg-background flex flex-col">
        {/* Sticky Header - Mobile */}
        <div className="md:hidden bg-primary backdrop-blur-sm border-b border-primary-foreground/20 sticky top-0 z-[1000]">
          <div className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate(`/tasks/${bid.tasks?.id || taskId}`)}
                className="shrink-0 h-9 w-9 text-primary-foreground hover:bg-primary-foreground/10"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <h1 className="text-lg font-semibold text-primary-foreground">Bid Details</h1>
            </div>
            {taskId && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate(`/messages?task=${taskId}`)}
                className="shrink-0 h-9 w-9 text-primary-foreground hover:bg-primary-foreground/10"
              >
                <MessageSquare className="h-5 w-5" />
              </Button>
            )}
          </div>
        </div>

        <div className={cn(
          "flex-1 overflow-y-auto",
          canAcceptBid ? "pb-32" : "pb-4"
        )}>
          {/* Status Banner */}
          {bid.status === 'accepted' && (
            <AcceptedBidBanner
              bidAmount={Number(bid.amount)}
              platformFeePercent={platformFeePercent}
              taskerEarnings={taskerEarnings}
              createdAt={bid.created_at}
              isTasker={isTasker}
            />
          )}
          
          {bid.status === 'pending' && (
            <section className="px-[9px] pt-4 mb-3">
              <div className="px-4 py-3 bg-warning/10 border border-warning/20 rounded-lg">
                <div className="flex items-center space-x-2">
                  <Clock className="h-4 w-4 text-warning flex-shrink-0" />
                  <p className="text-sm text-muted-foreground">Bid submitted and under review</p>
                </div>
              </div>
            </section>
          )}

          {/* Content Container */}
          <main className="space-y-3">
            {/* Task Hero */}
            <section className="px-[9px]">
              <div className="bg-background rounded-lg p-4 shadow-card border border-border">
                <div>
                  <h1 className="text-base font-bold text-foreground mb-2">{bid.tasks?.title}</h1>
                  <p className="text-xs text-muted-foreground">
                    Submitted {formatDistanceToNow(new Date(bid.created_at), { addSuffix: true })}
                  </p>
                </div>
                
                {bid.tasks?.budget && (
                  <div className="flex items-center justify-between pt-3 mt-3 border-t border-border">
                    <div>
                      <p className="text-xs text-muted-foreground">Task Budget</p>
                      <p className="text-sm font-semibold text-foreground">R{bid.tasks.budget}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">Bid Amount</p>
                      <p className={cn(
                        "text-lg font-bold",
                        parseFloat(bid.amount.toString()) <= parseFloat(bid.tasks.budget.toString())
                          ? "text-success"
                          : "text-warning"
                      )}>
                        R{bid.amount}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </section>
            
            {/* Tasker Profile & Proposal */}
            <section className="px-[9px]">
              <div className="bg-background rounded-lg p-4 shadow-card border border-border">
              <div className="flex items-start space-x-3 mb-4">
                <Avatar className="h-12 w-12 border border-border">
                  <AvatarImage 
                    src={bid.profiles?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${bid.tasker_id}`} 
                  />
                  <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                    {bid.profiles?.first_name?.charAt(0) || 'T'}
                  </AvatarFallback>
                </Avatar>
                
                <div className="flex-1">
                  <p className="font-semibold text-foreground">
                    {bid.profiles?.first_name && bid.profiles?.last_name
                      ? `${bid.profiles.first_name} ${bid.profiles.last_name}`
                      : 'Tasker'}
                  </p>
                  
                  {bid.profiles?.rating ? (
                    <div className="flex items-center space-x-1 mt-1">
                      <Star className="h-3 w-3 fill-warning text-warning" />
                      <span className="text-xs font-medium text-foreground">{bid.profiles.rating.toFixed(1)}</span>
                      <span className="text-xs text-muted-foreground">
                        ({bid.profiles.total_reviews || 0} reviews)
                      </span>
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground mt-1">New tasker</p>
                  )}

                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {bid.profiles?.kyc_status === 'verified' && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-success/10 text-success">
                        <CheckCircle className="h-2.5 w-2.5 mr-0.5" />
                        Verified
                      </span>
                    )}
                    {bid.profiles?.kyc_status === 'pending' && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-warning/10 text-warning">
                        <Clock className="h-2.5 w-2.5 mr-0.5" />
                        Verification Pending
                      </span>
                    )}
                    {bid.profiles?.total_reviews && bid.profiles.total_reviews > 50 && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-primary/10 text-primary">
                        <Award className="h-2.5 w-2.5 mr-0.5" />
                        Top Rated
                      </span>
                    )}
                    {bid.profiles?.total_reviews && bid.profiles.total_reviews > 0 && (
                      <span className="text-xs px-2 py-0.5 bg-muted text-muted-foreground rounded">
                        {bid.profiles.total_reviews} completed tasks
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Proposal Message */}
              <div className="pt-4 border-t border-border">
                <div className="mb-2">
                  <h3 className="font-semibold text-foreground text-sm">Tasker's Proposal</h3>
                </div>
                {bid.message ? (
                  <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">
                    {bid.message}
                  </p>
                ) : (
                  <p className="text-sm text-muted-foreground italic">
                    No detailed proposal message provided
                  </p>
                )}
              </div>

              {/* Bid Details */}
              <div className="pt-4 border-t border-border mt-4">
                <h3 className="font-semibold text-foreground text-sm mb-3">Bid Summary</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Status</p>
                    <span className={cn(
                      "inline-flex items-center px-2 py-1 rounded text-xs font-medium capitalize",
                      bid.status === 'accepted' && "bg-success/10 text-success",
                      bid.status === 'pending' && "bg-warning/10 text-warning",
                      bid.status === 'rejected' && "bg-destructive/10 text-destructive"
                    )}>
                      {bid.status}
                    </span>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground mb-1">Submitted</p>
                    <p className="text-sm text-foreground">
                      {new Date(bid.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </div>
              </div>
            </section>

            {/* Payment Status Card */}
            {bid.status === 'accepted' && (
              <section className="px-[9px]">
                <div className="bg-background rounded-lg p-4 shadow-card border border-border">
                <div className="flex items-start space-x-3 mb-3">
                  <div className="p-2 bg-warning/10 rounded-lg">
                    <AlertCircle className="h-5 w-5 text-warning" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-foreground mb-1">Payment Required</h3>
                    <p className="text-sm text-muted-foreground">
                      Complete payment to proceed with this task
                    </p>
                  </div>
                </div>
                
                <div className="bg-warning/10 border border-warning/20 rounded-lg p-3 space-y-2">
                  <div className="flex items-start space-x-2">
                    <CheckCircle className="h-4 w-4 text-warning flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-foreground">
                      Funds will be held securely in escrow until task completion
                    </p>
                  </div>
                  <div className="flex items-start space-x-2">
                    <CheckCircle className="h-4 w-4 text-warning flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-foreground">
                      Payment is released only when you approve the completed work
                    </p>
                  </div>
                  <div className="flex items-start space-x-2">
                    <CheckCircle className="h-4 w-4 text-warning flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-foreground">
                      You'll be notified once the tasker begins work
                    </p>
                  </div>
                </div>
                </div>
              </section>
            )}

            {/* Portfolio & Evidence */}
            <section className="px-[9px]">
              <div className="bg-background rounded-lg p-4 shadow-card border border-border">
              <div className="flex items-center space-x-2 mb-3">
                <h3 className="font-semibold text-foreground">Portfolio & Work Evidence</h3>
                {bid.attachments && bid.attachments.length > 0 && (
                  <span className="text-xs text-muted-foreground">({bid.attachments.length})</span>
                )}
              </div>
              
              {bid.attachments && Array.isArray(bid.attachments) && bid.attachments.length > 0 ? (
                <>
                  {/* LinkedIn-style photo layout */}
                  {(() => {
                    const photos = bid.attachments;
                    
                    if (photos.length === 1) {
                      return (
                        <div 
                          className="w-full aspect-[16/9] overflow-hidden cursor-pointer hover:opacity-90 transition-opacity rounded-lg"
                          onClick={() => setSelectedImageUrl(photos[0])}
                        >
                          <img 
                            className="w-full h-full object-cover" 
                            src={photos[0]} 
                            alt="Portfolio photo"
                            loading="lazy"
                            onError={(e) => {
                              e.currentTarget.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="100" height="100"%3E%3Crect fill="%23ddd" width="100" height="100"/%3E%3Ctext x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" fill="%23999"%3EImage%3C/text%3E%3C/svg%3E';
                            }}
                          />
                        </div>
                      );
                    }

                    if (photos.length === 2) {
                      return (
                        <div className="grid grid-cols-2 gap-1">
                          {photos.map((photo, idx) => (
                            <div 
                              key={idx} 
                              className="aspect-square overflow-hidden cursor-pointer hover:opacity-90 transition-opacity rounded-lg"
                              onClick={() => setSelectedImageUrl(photo)}
                            >
                              <img 
                                className="w-full h-full object-cover" 
                                src={photo} 
                                alt={`Portfolio photo ${idx + 1}`}
                                loading="lazy"
                                onError={(e) => {
                                  e.currentTarget.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="100" height="100"%3E%3Crect fill="%23ddd" width="100" height="100"/%3E%3Ctext x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" fill="%23999"%3EImage%3C/text%3E%3C/svg%3E';
                                }}
                              />
                            </div>
                          ))}
                        </div>
                      );
                    }

                    if (photos.length === 3) {
                      return (
                        <div className="space-y-1">
                          <div className="grid grid-cols-2 gap-1">
                            {photos.slice(0, 2).map((photo, idx) => (
                              <div 
                                key={idx} 
                                className="aspect-square overflow-hidden cursor-pointer hover:opacity-90 transition-opacity rounded-lg"
                                onClick={() => setSelectedImageUrl(photo)}
                              >
                                <img 
                                  className="w-full h-full object-cover" 
                                  src={photo} 
                                  alt={`Portfolio photo ${idx + 1}`}
                                  loading="lazy"
                                  onError={(e) => {
                                    e.currentTarget.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="100" height="100"%3E%3Crect fill="%23ddd" width="100" height="100"/%3E%3Ctext x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" fill="%23999"%3EImage%3C/text%3E%3C/svg%3E';
                                  }}
                                />
                              </div>
                            ))}
                          </div>
                          <div 
                            className="w-full aspect-[2/1] overflow-hidden cursor-pointer hover:opacity-90 transition-opacity rounded-lg"
                            onClick={() => setSelectedImageUrl(photos[2])}
                          >
                            <img 
                              className="w-full h-full object-cover" 
                              src={photos[2]} 
                              alt="Portfolio photo 3"
                              loading="lazy"
                              onError={(e) => {
                                e.currentTarget.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="100" height="100"%3E%3Crect fill="%23ddd" width="100" height="100"/%3E%3Ctext x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" fill="%23999"%3EImage%3C/text%3E%3C/svg%3E';
                              }}
                            />
                          </div>
                        </div>
                      );
                    }

                    if (photos.length === 4) {
                      return (
                        <div className="grid grid-cols-2 gap-1">
                          {photos.map((photo, idx) => (
                            <div 
                              key={idx} 
                              className="aspect-square overflow-hidden cursor-pointer hover:opacity-90 transition-opacity rounded-lg"
                              onClick={() => setSelectedImageUrl(photo)}
                            >
                              <img 
                                className="w-full h-full object-cover" 
                                src={photo} 
                                alt={`Portfolio photo ${idx + 1}`}
                                loading="lazy"
                                onError={(e) => {
                                  e.currentTarget.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="100" height="100"%3E%3Crect fill="%23ddd" width="100" height="100"/%3E%3Ctext x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" fill="%23999"%3EImage%3C/text%3E%3C/svg%3E';
                                }}
                              />
                            </div>
                          ))}
                        </div>
                      );
                    }

                    // 5+ photos
                    return (
                      <div className="grid grid-cols-2 gap-1">
                        {photos.slice(0, 3).map((photo, idx) => (
                          <div 
                            key={idx} 
                            className="aspect-square overflow-hidden cursor-pointer hover:opacity-90 transition-opacity rounded-lg"
                            onClick={() => setSelectedImageUrl(photo)}
                          >
                            <img 
                              className="w-full h-full object-cover" 
                              src={photo} 
                              alt={`Portfolio photo ${idx + 1}`}
                              loading="lazy"
                              onError={(e) => {
                                e.currentTarget.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="100" height="100"%3E%3Crect fill="%23ddd" width="100" height="100"/%3E%3Ctext x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" fill="%23999"%3EImage%3C/text%3E%3C/svg%3E';
                              }}
                            />
                          </div>
                        ))}
                        <div 
                          className="aspect-square overflow-hidden bg-muted/50 flex flex-col items-center justify-center cursor-pointer hover:bg-muted/70 transition-colors relative rounded-lg"
                          onClick={() => setSelectedImageUrl(photos[3])}
                        >
                          <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <p className="text-2xl md:text-3xl font-bold text-foreground">+{photos.length - 3}</p>
                            <p className="text-xs md:text-sm text-muted-foreground mt-1">more photos</p>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                  
                  <div className="pt-3 mt-3 border-t border-border flex items-start space-x-2">
                    <CheckCircle className="h-4 w-4 text-success flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-muted-foreground">
                      Portfolio verified by tasker • Click images to view full size
                    </p>
                  </div>
                </>
              ) : (
                <div className="py-8 text-center">
                  <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mx-auto mb-3">
                    <ImageIcon className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    No portfolio images attached to this bid
                  </p>
                </div>
              )}
              </div>
            </section>
            
            {/* Task Progress Timeline */}
            {bid.status === 'accepted' && (
              <section className="px-[9px]">
                <div className="bg-background rounded-lg p-4 shadow-card border border-border">
                <h3 className="font-semibold text-foreground mb-4">Task Progress</h3>
                
                <div className="space-y-4">
                  {/* Bid Accepted - Completed */}
                  <div className="flex items-start space-x-3">
                    <div className="flex flex-col items-center">
                      <div className="w-8 h-8 rounded-full bg-success flex items-center justify-center">
                        <CheckCircle className="h-4 w-4 text-white" />
                      </div>
                      <div className="w-0.5 h-12 bg-success mt-1"></div>
                    </div>
                    <div className="flex-1 pt-1">
                      <p className="font-medium text-foreground text-sm">Bid Accepted</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {new Date(bid.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  
                  {/* Awaiting Payment - Current */}
                  <div className="flex items-start space-x-3">
                    <div className="flex flex-col items-center">
                      <div className="w-8 h-8 rounded-full bg-warning flex items-center justify-center animate-pulse">
                        <Clock className="h-4 w-4 text-white" />
                      </div>
                      <div className="w-0.5 h-12 bg-muted mt-1"></div>
                    </div>
                    <div className="flex-1 pt-1">
                      <p className="font-medium text-foreground text-sm">Awaiting Payment</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Complete escrow payment to proceed
                      </p>
                    </div>
                  </div>
                  
                  {/* Task in Progress - Future */}
                  <div className="flex items-start space-x-3">
                    <div className="flex flex-col items-center">
                      <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                        <span className="text-xs text-muted-foreground font-medium">3</span>
                      </div>
                      <div className="w-0.5 h-12 bg-muted mt-1"></div>
                    </div>
                    <div className="flex-1 pt-1">
                      <p className="font-medium text-muted-foreground text-sm">Task in Progress</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Tasker will begin work after payment
                      </p>
                    </div>
                  </div>
                  
                  {/* Task Completed - Future */}
                  <div className="flex items-start space-x-3">
                    <div className="flex flex-col items-center">
                      <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                        <span className="text-xs text-muted-foreground font-medium">4</span>
                      </div>
                    </div>
                    <div className="flex-1 pt-1">
                      <p className="font-medium text-muted-foreground text-sm">Task Completed</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Review and approve work
                      </p>
                    </div>
                  </div>
                </div>
                </div>
              </section>
            )}
          </main>
        </div>

        {/* Bottom Action Bar - Fixed */}
        {canAcceptBid && !(updateBidStatus.isPending || isProcessing) && (
          <div className="fixed bottom-0 left-0 right-0 bg-card border-t border-border px-[9px] py-3 z-40 safe-area-bottom">
            <div className="max-w-2xl mx-auto space-y-2">
              <div className="flex gap-2">
                {taskId && (
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => navigate(`/messages?task=${taskId}`)}
                    className="h-11 w-11 flex-shrink-0"
                    aria-label="Contact tasker"
                  >
                    <MessageSquare className="h-5 w-5" />
                  </Button>
                )}
                <Button
                  size="lg"
                  onClick={handleAcceptBid}
                  className="flex-1 min-w-0 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-lg h-11"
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

      {/* Image Preview Dialog */}
      <Dialog open={!!selectedImageUrl} onOpenChange={() => setSelectedImageUrl(null)}>
        <DialogContent className="max-w-4xl w-full p-0 bg-background/95">
          <div className="relative w-full h-[80vh] flex items-center justify-center">
            <button
              onClick={() => setSelectedImageUrl(null)}
              className="absolute top-4 right-4 z-50 p-2 bg-card/10 hover:bg-card/20 rounded-full transition-colors"
            >
              <ArrowLeft className="h-6 w-6 text-white" />
            </button>
            {selectedImageUrl && (
              <img
                src={selectedImageUrl}
                alt="Full size"
                className="max-w-full max-h-full object-contain"
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
