import { useParams, useNavigate, Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useBids } from "@/hooks/useBids";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { 
  ArrowLeft, MapPin, Calendar, DollarSign, Clock, 
  MessageCircle, Star, BadgeCheck, Loader2, AlertCircle 
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import type { Tables } from "@/integrations/supabase/types";

type Task = Tables<'tasks'>;
type Profile = Tables<'profiles'>;

export default function TaskDetail() {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const { bids, loading: bidsLoading } = useBids(taskId);
  
  const [task, setTask] = useState<Task | null>(null);
  const [client, setClient] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  
  // Bid form state
  const [bidAmount, setBidAmount] = useState("");
  const [bidMessage, setBidMessage] = useState("");
  const [etaDays, setEtaDays] = useState("1");
  
  // Check if user already has a bid
  const userBid = bids.find(bid => bid.tasker_id === user?.id);
  const isTaskOwner = task?.client_id === user?.id;
  const canBid = !isTaskOwner && profile?.role === 'tasker' && task?.status === 'open' && !userBid;

  useEffect(() => {
    const fetchTaskDetails = async () => {
      if (!taskId) return;
      
      try {
        setLoading(true);
        
        // Fetch task
        const { data: taskData, error: taskError } = await supabase
          .from('tasks')
          .select('*')
          .eq('id', taskId)
          .single();
        
        if (taskError) throw taskError;
        setTask(taskData);
        
        // Fetch client profile
        const { data: clientData, error: clientError } = await supabase
          .from('profiles')
          .select('*')
          .eq('user_id', taskData.client_id)
          .single();
        
        if (clientError) throw clientError;
        setClient(clientData);
        
      } catch (error) {
        console.error('Error fetching task:', error);
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Failed to load task details',
        });
      } finally {
        setLoading(false);
      }
    };

    fetchTaskDetails();
  }, [taskId, toast]);

  const handlePlaceBid = async () => {
    if (!user || !taskId) return;
    
    if (!bidAmount || parseFloat(bidAmount) <= 0) {
      toast({
        variant: 'destructive',
        title: 'Invalid bid',
        description: 'Please enter a valid bid amount',
      });
      return;
    }

    try {
      setSubmitting(true);
      
      const { error } = await supabase
        .from('bids')
        .insert({
          task_id: taskId,
          tasker_id: user.id,
          amount: parseFloat(bidAmount),
          message: bidMessage || null,
          eta_days: parseInt(etaDays),
        });
      
      if (error) throw error;
      
      toast({
        title: 'Bid placed successfully!',
        description: 'The client will be notified of your bid',
      });
      
      // Reset form
      setBidAmount("");
      setBidMessage("");
      setEtaDays("1");
      
      // Reload page to show the bid
      window.location.reload();
      
    } catch (error) {
      console.error('Error placing bid:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to place bid',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAcceptBid = async (bidId: string) => {
    if (!taskId) return;
    
    try {
      setSubmitting(true);
      
      // Call edge function to accept bid and create escrow
      const { error } = await supabase.functions.invoke('accept-bid', {
        body: { bidId, taskId },
      });
      
      if (error) throw error;
      
      toast({
        title: 'Bid accepted!',
        description: 'The tasker has been notified',
      });
      
      navigate('/my-tasks');
      
    } catch (error) {
      console.error('Error accepting bid:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to accept bid',
      });
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!task) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="flex flex-col items-center gap-4 pt-6">
            <AlertCircle className="h-12 w-12 text-muted-foreground" />
            <div className="text-center">
              <h2 className="text-lg font-semibold mb-2">Task not found</h2>
              <p className="text-sm text-muted-foreground mb-4">
                This task may have been deleted or you don't have access to view it.
              </p>
              <Button onClick={() => navigate('/explore')}>
                Browse Tasks
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="flex items-center gap-3 p-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
            className="rounded-full"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-lg font-semibold">Task Details</h1>
        </div>
      </div>

      <div className="max-w-3xl mx-auto p-4 space-y-4">
        {/* Task Status & Urgency */}
        <div className="flex items-center gap-2">
          <Badge variant={task.status === 'open' ? 'default' : 'secondary'}>
            {task.status}
          </Badge>
          {task.is_urgent && (
            <Badge variant="destructive">Urgent</Badge>
          )}
        </div>

        {/* Task Title */}
        <div>
          <h2 className="text-2xl font-bold text-foreground mb-2">{task.title}</h2>
          <p className="text-muted-foreground">{task.description}</p>
        </div>

        {/* Task Details */}
        <Card>
          <CardContent className="pt-6 space-y-4">
            {task.category && (
              <div className="flex items-start gap-3">
                <Badge variant="outline" className="mt-1">{task.category}</Badge>
              </div>
            )}
            
            {task.budget && (
              <div className="flex items-center gap-3">
                <DollarSign className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-sm text-muted-foreground">Budget</p>
                  <p className="font-semibold">R{task.budget}</p>
                </div>
              </div>
            )}
            
            {task.location && (
              <div className="flex items-center gap-3">
                <MapPin className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-sm text-muted-foreground">Location</p>
                  <p className="font-medium">{task.location}</p>
                </div>
              </div>
            )}
            
            <div className="flex items-center gap-3">
              <Clock className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Posted</p>
                <p className="font-medium">
                  {formatDistanceToNow(new Date(task.created_at), { addSuffix: true })}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Client Info */}
        {client && (
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <Avatar className="h-12 w-12">
                  <AvatarImage src={client.avatar_url || undefined} />
                  <AvatarFallback>
                    {client.first_name?.charAt(0)}{client.last_name?.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold">
                      {client.first_name} {client.last_name}
                    </p>
                    {client.kyc_status === 'verified' && (
                      <BadgeCheck className="h-4 w-4 text-primary" />
                    )}
                  </div>
                  <div className="flex items-center gap-1 text-sm text-muted-foreground">
                    <Star className="h-4 w-4 fill-warning text-warning" />
                    <span>{client.rating || 0}</span>
                    <span>({client.total_reviews || 0} reviews)</span>
                  </div>
                </div>
                <Button variant="outline" size="sm" asChild>
                  <Link to={`/messages?thread=${task.id}`}>
                    <MessageCircle className="h-4 w-4 mr-2" />
                    Message
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        <Separator />

        {/* Bid Section */}
        {canBid && (
          <Card>
            <CardContent className="pt-6 space-y-4">
              <h3 className="font-semibold text-lg">Place Your Bid</h3>
              
              <div>
                <label className="text-sm font-medium mb-2 block">Bid Amount (ZAR)</label>
                <Input
                  type="number"
                  placeholder="Enter your bid amount"
                  value={bidAmount}
                  onChange={(e) => setBidAmount(e.target.value)}
                />
              </div>
              
              <div>
                <label className="text-sm font-medium mb-2 block">Estimated Completion (days)</label>
                <Input
                  type="number"
                  min="1"
                  value={etaDays}
                  onChange={(e) => setEtaDays(e.target.value)}
                />
              </div>
              
              <div>
                <label className="text-sm font-medium mb-2 block">Message to Client (Optional)</label>
                <Textarea
                  placeholder="Explain why you're the best fit for this task..."
                  value={bidMessage}
                  onChange={(e) => setBidMessage(e.target.value)}
                  rows={4}
                />
              </div>
              
              <Button 
                onClick={handlePlaceBid} 
                disabled={submitting}
                className="w-full"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Placing Bid...
                  </>
                ) : (
                  'Place Bid'
                )}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* User's Existing Bid */}
        {userBid && (
          <Card className="border-primary">
            <CardContent className="pt-6">
              <h3 className="font-semibold text-lg mb-4">Your Bid</h3>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Amount:</span>
                  <span className="font-semibold">R{userBid.amount}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">ETA:</span>
                  <span className="font-semibold">{userBid.eta_days} days</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Status:</span>
                  <Badge>{userBid.status}</Badge>
                </div>
                {userBid.message && (
                  <div className="pt-2">
                    <p className="text-sm text-muted-foreground">Message:</p>
                    <p className="text-sm mt-1">{userBid.message}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* All Bids (Task Owner View) */}
        {isTaskOwner && (
          <div className="space-y-4">
            <h3 className="font-semibold text-lg">
              Bids Received ({bids.length})
            </h3>
            
            {bidsLoading ? (
              <Card>
                <CardContent className="flex justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </CardContent>
              </Card>
            ) : bids.length === 0 ? (
              <Card>
                <CardContent className="text-center py-8 text-muted-foreground">
                  No bids yet. Share your task to get more bids!
                </CardContent>
              </Card>
            ) : (
              bids.map((bid) => (
                <Card key={bid.id}>
                  <CardContent className="pt-6 space-y-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarImage src={bid.tasker?.avatar_url || undefined} />
                          <AvatarFallback>
                            {bid.tasker?.first_name?.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-semibold">
                              {bid.tasker?.first_name} {bid.tasker?.last_name}
                            </p>
                            {bid.tasker?.kyc_status === 'verified' && (
                              <BadgeCheck className="h-4 w-4 text-primary" />
                            )}
                          </div>
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <Star className="h-3 w-3 fill-warning text-warning" />
                            <span>{bid.tasker?.rating || 0}</span>
                            <span>({bid.tasker?.total_reviews || 0})</span>
                          </div>
                        </div>
                      </div>
                      <Badge variant={bid.status === 'accepted' ? 'default' : 'secondary'}>
                        {bid.status}
                      </Badge>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-muted-foreground">Bid Amount</p>
                        <p className="text-lg font-bold text-primary">R{bid.amount}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Completion Time</p>
                        <p className="font-semibold">{bid.eta_days} days</p>
                      </div>
                    </div>
                    
                    {bid.message && (
                      <div>
                        <p className="text-sm text-muted-foreground mb-1">Message:</p>
                        <p className="text-sm">{bid.message}</p>
                      </div>
                    )}
                    
                    {bid.status === 'pending' && task.status === 'open' && (
                      <Button 
                        onClick={() => handleAcceptBid(bid.id)}
                        disabled={submitting}
                        className="w-full"
                      >
                        {submitting ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Accepting...
                          </>
                        ) : (
                          'Accept Bid'
                        )}
                      </Button>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
