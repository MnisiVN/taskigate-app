import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { BidDetailsSkeleton } from "@/components/BidDetailsSkeleton";
import { Header } from "@/components/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Clock, Star, CheckCircle, MapPin, Calendar } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export default function BidDetailPage() {
  const { bidId } = useParams<{ bidId: string }>();
  const [searchParams] = useSearchParams();
  const taskId = searchParams.get("taskId");
  const navigate = useNavigate();

  const { data: bid, isLoading, error } = useQuery({
    queryKey: ["bid-details", bidId],
    queryFn: async () => {
      if (!bidId) throw new Error("Bid ID is required");

      const { data, error } = await supabase
        .from("bids")
        .select(`
          *,
          profiles:tasker_id (
            first_name,
            last_name,
            avatar_url,
            rating,
            total_reviews,
            kyc_status,
            bio,
            location
          ),
          tasks:task_id (
            title,
            description,
            budget,
            location,
            status
          )
        `)
        .eq("id", bidId)
        .single();

      if (error) throw error;
      if (!data) throw new Error("Bid not found");

      return data;
    },
    enabled: !!bidId,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <BidDetailsSkeleton onBack={() => navigate(-1)} />
        </div>
      </div>
    );
  }

  if (error || !bid) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-semibold mb-2">Bid not found</h2>
          <p className="text-muted-foreground mb-4">The bid you're looking for doesn't exist or has been removed.</p>
          <Button onClick={() => navigate(-1)}>
            Go back
          </Button>
        </div>
      </div>
    );
  }

  const taskerName = `${bid.profiles?.first_name || ''} ${bid.profiles?.last_name || ''}`.trim() || 'Anonymous';
  const taskerInitials = `${bid.profiles?.first_name?.[0] || ''}${bid.profiles?.last_name?.[0] || ''}`.toUpperCase();

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      {/* Mobile Header */}
      <div className="md:hidden bg-primary backdrop-blur-sm border-b border-primary-foreground/20 sticky top-0 z-50">
        <div className="flex items-center gap-3 p-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => taskId ? navigate(`/tasks/${taskId}`) : navigate(-1)}
            className="text-primary-foreground"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-lg font-semibold text-primary-foreground">Bid Details</h1>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Desktop Back Button */}
        <Button
          variant="ghost"
          onClick={() => taskId ? navigate(`/tasks/${taskId}`) : navigate(-1)}
          className="hidden md:flex items-center gap-2 mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Task
        </Button>

        <div className="space-y-6">
          {/* Tasker Profile */}
          <Card>
            <CardHeader>
              <CardTitle>Tasker Profile</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-start gap-4">
                <Avatar className="w-16 h-16 border-2 border-border">
                  <AvatarImage src={bid.profiles?.avatar_url || undefined} />
                  <AvatarFallback className="bg-secondary text-secondary-foreground">
                    {taskerInitials}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-xl font-semibold text-foreground">{taskerName}</h3>
                    {bid.profiles?.kyc_status === 'verified' && (
                      <CheckCircle className="w-5 h-5 text-primary" />
                    )}
                  </div>
                  {bid.profiles?.rating && (
                    <div className="flex items-center gap-1 mb-2">
                      <Star className="w-4 h-4 fill-warning text-warning" />
                      <span className="text-sm text-muted-foreground">
                        {Number(bid.profiles.rating).toFixed(1)} ({bid.profiles?.total_reviews || 0} reviews)
                      </span>
                    </div>
                  )}
                  {bid.profiles?.location && (
                    <div className="flex items-center gap-1 text-sm text-muted-foreground mb-2">
                      <MapPin className="w-4 h-4" />
                      {bid.profiles.location}
                    </div>
                  )}
                  {bid.profiles?.bio && (
                    <p className="text-sm text-muted-foreground mt-2">{bid.profiles.bio}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Bid Details */}
          <Card>
            <CardHeader>
              <CardTitle>Bid Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Bid Amount</p>
                  <p className="text-2xl font-bold text-foreground">R{bid.amount}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Estimated Time</p>
                  <div className="flex items-center gap-1">
                    <Clock className="w-4 h-4 text-muted-foreground" />
                    <p className="text-lg font-semibold text-foreground">
                      {bid.eta_days} day{bid.eta_days !== 1 ? 's' : ''}
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-sm text-muted-foreground mb-1">Status</p>
                <Badge variant={
                  bid.status === 'accepted' ? 'success' : 
                  bid.status === 'rejected' ? 'destructive' : 
                  'outline'
                }>
                  {bid.status}
                </Badge>
              </div>

              <div>
                <p className="text-sm text-muted-foreground mb-1">Submitted</p>
                <div className="flex items-center gap-1 text-sm text-foreground">
                  <Calendar className="w-4 h-4" />
                  {formatDistanceToNow(new Date(bid.created_at), { addSuffix: true })}
                </div>
              </div>

              {bid.message && (
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Proposal Message</p>
                  <div className="bg-muted/50 p-4 rounded-lg">
                    <p className="text-sm text-foreground whitespace-pre-wrap">{bid.message}</p>
                  </div>
                </div>
              )}

              {bid.attachments && bid.attachments.length > 0 && (
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Attachments</p>
                  <div className="space-y-2">
                    {bid.attachments.map((attachment: string, index: number) => (
                      <a
                        key={index}
                        href={attachment}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 p-2 bg-muted rounded-lg hover:bg-muted/80 transition-colors"
                      >
                        <span className="text-sm text-primary">View Attachment {index + 1}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Task Info */}
          {bid.tasks && (
            <Card>
              <CardHeader>
                <CardTitle>Task Details</CardTitle>
              </CardHeader>
              <CardContent>
                <h4 className="font-semibold text-foreground mb-2">{bid.tasks.title}</h4>
                <p className="text-sm text-muted-foreground mb-3">{bid.tasks.description}</p>
                <div className="flex flex-wrap gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Budget:</span>{' '}
                    <span className="font-medium text-foreground">R{bid.tasks.budget}</span>
                  </div>
                  {bid.tasks.location && (
                    <div>
                      <span className="text-muted-foreground">Location:</span>{' '}
                      <span className="font-medium text-foreground">{bid.tasks.location}</span>
                    </div>
                  )}
                  <div>
                    <span className="text-muted-foreground">Status:</span>{' '}
                    <Badge variant="outline" className="ml-1">{bid.tasks.status}</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => taskId ? navigate(`/tasks/${taskId}`) : navigate(-1)}
            >
              Back to Task
            </Button>
            {bid.status === 'pending' && (
              <Button className="flex-1">
                Accept Bid
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
