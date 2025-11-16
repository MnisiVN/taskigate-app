import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useBids } from "@/hooks/useBids";
import { useEscrow } from "@/hooks/useEscrow";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TaskStatusBadge } from "@/components/task/TaskStatusBadge";
import { EscrowStatusCard } from "@/components/task/EscrowStatusCard";
import { ClientProfileCard } from "@/components/task/ClientProfileCard";
import { BidCard } from "@/components/task/BidCard";
import { WorkflowActionButtons } from "@/components/task/WorkflowActionButtons";
import { TaskTitleCard } from "@/components/task-details/TaskTitleCard";
import { TaskDescriptionCard } from "@/components/task-details/TaskDescriptionCard";
import { TaskPhotosCard } from "@/components/task-details/TaskPhotosCard";
import { AssignedTaskerCard } from "@/components/task-details/AssignedTaskerCard";
import { ArrowLeft, Bell, Loader2, AlertCircle } from "lucide-react";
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
  const { escrow, loading: escrowLoading } = useEscrow(taskId);
  
  const [task, setTask] = useState<Task | null>(null);
  const [client, setClient] = useState<Profile | null>(null);
  const [tasker, setTasker] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  
  // Bid form state
  const [bidAmount, setBidAmount] = useState("");
  const [bidMessage, setBidMessage] = useState("");
  const [etaDays, setEtaDays] = useState("1");
  
  // Check user status
  const userBid = bids.find(bid => bid.tasker_id === user?.id);
  const isTaskOwner = task?.client_id === user?.id;
  const canBid = !isTaskOwner && profile?.role === 'tasker' && task?.status === 'open' && !userBid;
  
  // Find accepted bid to get tasker info
  const acceptedBid = task?.accepted_bid_id ? bids.find(b => b.id === task.accepted_bid_id) : null;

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
        
        // Fetch tasker profile if task is assigned
        if (taskData.accepted_bid_id) {
          const { data: bidData } = await supabase
            .from('bids')
            .select('tasker_id')
            .eq('id', taskData.accepted_bid_id)
            .single();
            
          if (bidData) {
            const { data: taskerData } = await supabase
              .from('profiles')
              .select('*')
              .eq('user_id', bidData.tasker_id)
              .single();
              
            if (taskerData) setTasker(taskerData);
          }
        }
        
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
      const { error } = await supabase.functions.invoke('accept-bid', {
        body: { bidId, taskId }
      });

      if (error) throw error;

      toast({
        title: 'Bid accepted!',
        description: 'Proceeding to escrow payment...',
      });

      // Reload page to show updated state
      window.location.reload();
    } catch (error) {
      console.error('Error accepting bid:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to accept bid',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || bidsLoading || escrowLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!task) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-6 bg-background">
        <AlertCircle className="w-12 h-12 text-destructive mb-4" />
        <h2 className="text-xl font-semibold mb-2">Task not found</h2>
        <p className="text-muted-foreground mb-4 text-center">
          This task may have been deleted or you don't have permission to view it.
        </p>
        <Button onClick={() => navigate('/')}>Go Home</Button>
      </div>
    );
  }

  const isAssignedTasker = acceptedBid?.tasker_id === user?.id;

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Mobile Header */}
      <header className="bg-primary text-primary-foreground px-3 py-3 sticky top-0 z-10 border-b border-border">
        <div className="max-w-lg mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(-1)}
              className="text-primary-foreground hover:bg-primary-foreground/10"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="text-base font-semibold">Task Details</h1>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="text-primary-foreground hover:bg-primary-foreground/10"
          >
            <Bell className="w-5 h-5" />
          </Button>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-3 py-3 space-y-3">
        {/* Task Title and Info */}
        <TaskTitleCard
          title={task.title}
          budget={`R${task.budget}`}
          location={task.location || 'Remote'}
          isRemote={task.location_type === 'remote'}
          category={task.category || undefined}
          timeAgo={formatDistanceToNow(new Date(task.created_at), { addSuffix: true })}
          postedBy={client ? {
            name: `${client.first_name} ${client.last_name}`,
            avatar: client.avatar_url || ''
          } : undefined}
          totalBidCount={bids.length}
          isTaskOwner={isTaskOwner}
        />

        {/* Status Badge */}
        <TaskStatusBadge status={task.status} />

        {/* Task Description */}
        <TaskDescriptionCard description={task.description} />

        {/* Task Photos */}
        {task.attachments && task.attachments.length > 0 && (
          <TaskPhotosCard photos={task.attachments} />
        )}

        {/* Client Profile */}
        {client && !isTaskOwner && (
          <div>
            <h3 className="text-sm font-semibold text-foreground mb-2 px-1">Client</h3>
            <ClientProfileCard
              client={client}
              onMessage={() => navigate(`/messages?thread=${taskId}`)}
            />
          </div>
        )}

        {/* Escrow Status (if task has accepted bid) */}
        {escrow && (
          <div>
            <h3 className="text-sm font-semibold text-foreground mb-2 px-1">Escrow Status</h3>
            <EscrowStatusCard
              status={escrow.status}
              progress={escrow.progressPercent}
              timeline={escrow.timeline}
            />
          </div>
        )}

        {/* Assigned Tasker (for clients, if bid accepted) */}
        {acceptedBid && tasker && isTaskOwner && (
          <div>
            <h3 className="text-sm font-semibold text-foreground mb-2 px-1">Assigned Tasker</h3>
            <AssignedTaskerCard
              tasker={{
                first_name: tasker.first_name || undefined,
                last_name: tasker.last_name || undefined,
                avatar_url: tasker.avatar_url || undefined,
                rating: tasker.rating ? Number(tasker.rating) : undefined,
                total_reviews: tasker.total_reviews || undefined,
                id: tasker.user_id,
              }}
              bidAmount={Number(acceptedBid.amount)}
              bidMessage={acceptedBid.message || undefined}
              etaDays={acceptedBid.eta_days}
              onMessageClick={() => navigate(`/messages?thread=${taskId}`)}
              showMessageButton={true}
            />
          </div>
        )}

        {/* Workflow Actions */}
        {(isTaskOwner || isAssignedTasker) && (
          <WorkflowActionButtons
            taskStatus={task.status}
            userRole={profile?.role as 'client' | 'tasker'}
            isTaskOwner={isTaskOwner}
            isAssignedTasker={isAssignedTasker}
            onStartTask={async () => {
              try {
                setSubmitting(true);
                const { error } = await supabase.functions.invoke('start-task', {
                  body: { taskId }
                });
                if (error) throw error;
                toast({ title: 'Task started successfully!' });
                window.location.reload();
              } catch (error) {
                toast({ variant: 'destructive', title: 'Failed to start task' });
              } finally {
                setSubmitting(false);
              }
            }}
            onSubmitCompletion={async () => {
              navigate(`/tasks/${taskId}/submit-completion`);
            }}
            onApproveCompletion={async () => {
              try {
                setSubmitting(true);
                const { error } = await supabase.functions.invoke('complete-task', {
                  body: { taskId, approved: true }
                });
                if (error) throw error;
                toast({ title: 'Task completed! Payment released.' });
                window.location.reload();
              } catch (error) {
                toast({ variant: 'destructive', title: 'Failed to approve completion' });
              } finally {
                setSubmitting(false);
              }
            }}
            onRequestChanges={() => navigate(`/tasks/${taskId}/request-changes`)}
            onLeaveReview={() => navigate(`/tasks/${taskId}/review`)}
            loading={submitting}
          />
        )}

        {/* Bid Form (for taskers who can bid) */}
        {canBid && (
          <Card>
            <CardContent className="p-3 space-y-3">
              <h3 className="text-sm font-semibold text-foreground">Place Your Bid</h3>
              
              <div className="space-y-2">
                <Label htmlFor="bidAmount" className="text-xs">Bid Amount (R)</Label>
                <Input
                  id="bidAmount"
                  type="number"
                  value={bidAmount}
                  onChange={(e) => setBidAmount(e.target.value)}
                  placeholder="Enter your bid amount"
                  className="text-sm"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="etaDays" className="text-xs">Completion Time (days)</Label>
                <Input
                  id="etaDays"
                  type="number"
                  value={etaDays}
                  onChange={(e) => setEtaDays(e.target.value)}
                  placeholder="Days to complete"
                  min="1"
                  className="text-sm"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="bidMessage" className="text-xs">Message (optional)</Label>
                <Textarea
                  id="bidMessage"
                  value={bidMessage}
                  onChange={(e) => setBidMessage(e.target.value)}
                  placeholder="Tell the client why you're the best fit..."
                  rows={3}
                  className="text-sm"
                />
              </div>

              <Button
                onClick={handlePlaceBid}
                disabled={submitting || !bidAmount}
                className="w-full"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  'Submit Bid'
                )}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* User's existing bid */}
        {userBid && (
          <div>
            <h3 className="text-sm font-semibold text-foreground mb-2 px-1">Your Bid</h3>
            <BidCard bid={userBid} isOwn={true} showActions={false} />
          </div>
        )}

        {/* All Bids (for task owner) */}
        {isTaskOwner && task.status === 'open' && bids.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold text-foreground mb-2 px-1">
              Bids Received ({bids.length})
            </h3>
            <div className="space-y-2">
              {bids.map((bid) => (
                <BidCard
                  key={bid.id}
                  bid={bid}
                  onAccept={handleAcceptBid}
                  onViewProfile={(taskerId) => navigate(`/tasker/${taskerId}`)}
                  showActions={bid.status === 'pending'}
                />
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
