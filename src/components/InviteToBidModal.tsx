import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useClientOpenTasks } from "@/hooks/useClientOpenTasks";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Send, MapPin, Calendar, Loader2, 
  CheckCircle, AlertCircle, Plus, ArrowLeft, X 
} from "lucide-react";
import { format } from "date-fns";

interface InviteToBidModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  taskerId: string;
  taskerName: string;
}

export const InviteToBidModal = ({
  open,
  onOpenChange,
  taskerId,
  taskerName,
}: InviteToBidModalProps) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const { data: openTasks, isLoading } = useClientOpenTasks();
  const [invitingTaskId, setInvitingTaskId] = useState<string | null>(null);
  const [invitedTasks, setInvitedTasks] = useState<Set<string>>(new Set());

  const handleInvite = async (taskId: string, taskTitle: string) => {
    if (!user?.id) return;

    setInvitingTaskId(taskId);

    try {
      // Update task with preferred_tasker_id
      const { error: updateError } = await supabase
        .from('tasks')
        .update({ preferred_tasker_id: taskerId })
        .eq('id', taskId)
        .eq('client_id', user.id);

      if (updateError) throw updateError;

      // Send notification to tasker
      const { error: notifError } = await supabase.rpc('create_notification', {
        p_user_id: taskerId,
        p_type: 'new_bid',
        p_title: "You're Invited to Make an Offer!",
        p_message: `You've been invited to submit an offer on "${taskTitle}"`,
        p_task_id: taskId,
        p_metadata: { preferred_tasker: true },
      });

      if (notifError) console.error('Notification error:', notifError);

      // Send a message to the task thread
      const { error: msgError } = await supabase
        .from('messages')
        .insert({
          thread_id: taskId,
          thread_type: 'task',
          sender_id: user.id,
          body: `Hi ${taskerName}! I'd love for you to take a look at this task and submit a bid. Looking forward to hearing from you!`,
        });

      if (msgError) console.error('Message error:', msgError);

      setInvitedTasks(prev => new Set(prev).add(taskId));
      
      toast({
        title: 'Invitation Sent!',
        description: `${taskerName} has been invited to submit an offer on your task.`,
      });
    } catch (error) {
      console.error('Error inviting tasker:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to send invitation. Please try again.',
      });
    } finally {
      setInvitingTaskId(null);
    }
  };

  const handlePostNewTask = () => {
    onOpenChange(false);
    navigate('/post-task', { 
      state: { 
        preferredTaskerId: taskerId,
        preferredTaskerName: taskerName,
      } 
    });
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-full rounded-t-none p-0 flex flex-col">
        {/* Header with back button and X */}
        <div className="sticky top-0 z-10 bg-primary text-primary-foreground">
          <div className="flex items-center justify-between p-4">
            <div className="flex items-center gap-3">
              <Button 
                variant="outline" 
                size="icon" 
                onClick={() => onOpenChange(false)}
                className="h-10 w-10 border-primary-foreground/30 bg-primary/20 text-primary-foreground hover:bg-primary/40"
              >
                <ArrowLeft className="h-6 w-6" />
              </Button>
              <div>
                <h1 className="font-semibold">Invite to Make an Offer</h1>
                <p className="text-sm text-primary-foreground/70">{taskerName}</p>
              </div>
            </div>
            <Button
              variant="ghost" 
              size="icon" 
              onClick={() => onOpenChange(false)}
              className="rounded-full"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => (
                <Skeleton key={i} className="h-20 w-full rounded-xl" />
              ))}
            </div>
          ) : openTasks && openTasks.length > 0 ? (
            <>
              <p className="text-sm text-muted-foreground">
                Select a task to invite {taskerName} to submit an offer on:
              </p>
              <div className="space-y-3">
                {openTasks.map(task => {
                  const isInvited = invitedTasks.has(task.id);
                  const isInviting = invitingTaskId === task.id;

                  return (
                    <Card
                      key={task.id}
                      className={`p-4 rounded-xl transition-all ${
                        isInvited 
                          ? 'border-green-500/50 bg-green-500/5' 
                          : 'hover:border-primary/50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <h4 className="font-medium text-sm line-clamp-1">
                            {task.title}
                          </h4>
                          <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-muted-foreground">
                            <span className="font-medium text-foreground">
                              R{task.budget.toLocaleString()}
                            </span>
                            {task.location && (
                              <span className="flex items-center gap-0.5">
                                <MapPin className="h-3 w-3" />
                                {task.location.split(',')[0]}
                              </span>
                            )}
                            <span className="flex items-center gap-0.5">
                              <Calendar className="h-3 w-3" />
                              {format(new Date(task.created_at), 'MMM d')}
                            </span>
                          </div>
                        </div>
                        
                        {isInvited ? (
                          <Badge variant="secondary" className="bg-green-500/10 text-green-600 shrink-0">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Invited
                          </Badge>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => handleInvite(task.id, task.title)}
                            disabled={isInviting}
                            className="shrink-0"
                          >
                            {isInviting ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <>
                                <Send className="h-3 w-3 mr-1" />
                                Invite
                              </>
                            )}
                          </Button>
                        )}
                      </div>
                    </Card>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="text-center py-8">
              <AlertCircle className="h-12 w-12 mx-auto mb-3 text-muted-foreground" />
              <h4 className="font-medium mb-1">No Open Tasks</h4>
              <p className="text-sm text-muted-foreground mb-4">
                You don't have any open tasks to invite {taskerName} to.
              </p>
            </div>
          )}

          {/* Post New Task CTA */}
          <Card className="p-4 rounded-xl border-dashed border-2 hover:border-primary/50 transition-colors">
            <Button
              variant="ghost"
              className="w-full h-auto py-2 flex items-center gap-2 text-primary"
              onClick={handlePostNewTask}
            >
              <Plus className="h-5 w-5" />
              <span>Post a New Task for {taskerName}</span>
            </Button>
          </Card>
        </div>
      </SheetContent>
    </Sheet>
  );
};
