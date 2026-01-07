import { Check, Megaphone, UserCheck, Wrench, PartyPopper, AlertTriangle, XCircle, Coins } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { format, formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";
import type { Database } from "@/integrations/supabase/types";
import type { TaskStatusHistoryEntry } from "@/hooks/useTaskStatusHistory";

type TaskStatus = Database['public']['Enums']['task_status'];

interface TaskLifecycleTimelineProps {
  status: TaskStatus;
  escrowStatus?: string;
  createdAt: string;
  updatedAt?: string;
  statusHistory?: TaskStatusHistoryEntry[];
}

interface Stage {
  key: string;
  label: string;
  statuses: TaskStatus[];
  icon: typeof Megaphone;
  color: string;
  bgColor: string;
  emoji: string;
}

const stages: Stage[] = [
  { 
    key: 'posted', 
    label: 'Posted', 
    statuses: ['open'],
    icon: Megaphone,
    color: 'text-emerald-500',
    bgColor: 'bg-emerald-500',
    emoji: '📢'
  },
  { 
    key: 'assigned', 
    label: 'Assigned', 
    statuses: ['assigned', 'assigned_not_funded'],
    icon: UserCheck,
    color: 'text-emerald-500',
    bgColor: 'bg-emerald-500',
    emoji: '🤝'
  },
  { 
    key: 'funded', 
    label: 'Funded', 
    statuses: ['funded', 'in_escrow', 'assigned_funded'],
    icon: Coins,
    color: 'text-emerald-500',
    bgColor: 'bg-emerald-500',
    emoji: '💰'
  },
  { 
    key: 'in_progress', 
    label: 'In Progress', 
    statuses: ['in_progress', 'completion_requested', 'awaiting_review', 'issue_raised', 'amendment_approved', 'escalated', 'amendment_requested'],
    icon: Wrench,
    color: 'text-emerald-500',
    bgColor: 'bg-emerald-500',
    emoji: '⚡'
  },
  { 
    key: 'completed', 
    label: 'Completed', 
    statuses: ['completed'],
    icon: PartyPopper,
    color: 'text-emerald-500',
    bgColor: 'bg-emerald-500',
    emoji: '🎉'
  },
];

const getStageIndex = (status: TaskStatus, escrowStatus?: string): number => {
  // Check for "Funded" state - same logic as TaskStatusBanner
  if ((status === 'assigned' || status === 'assigned_not_funded') && escrowStatus === 'escrow_funded') {
    return stages.findIndex(s => s.key === 'funded');
  }
  if (status === 'assigned_funded') {
    return stages.findIndex(s => s.key === 'funded');
  }
  
  for (let i = 0; i < stages.length; i++) {
    if (stages[i].statuses.includes(status)) {
      return i;
    }
  }
  return -1;
};

const isTerminalStatus = (status: TaskStatus): boolean => {
  return ['cancelled', 'cancelled_pending_refund', 'disputed'].includes(status);
};

const getProgressMessage = (status: TaskStatus, escrowStatus?: string): string => {
  // Check for "Ready to Start" state - same logic as TaskStatusBanner
  if (status === 'funded' || (status === 'assigned' && escrowStatus === 'escrow_funded')) {
    return 'Payment secured. Waiting for the tasker to begin work.';
  }
  
  switch (status) {
    case 'open':
      return 'Your task is live and waiting for taskers to submit their offers.';
    case 'assigned':
      return 'A tasker has been selected. Awaiting payment to begin work.';
    case 'in_escrow':
      return 'Payment secured. Waiting for the tasker to begin work.';
    case 'in_progress':
      return 'Work is underway! The tasker is completing your task.';
    case 'completion_requested':
      return 'The tasker has submitted their work for your review.';
    case 'awaiting_review':
      return 'Please review the completed work and approve or request changes.';
    case 'issue_raised':
      return 'You raised an issue. Waiting for the tasker to respond.';
    case 'amendment_approved':
      return 'Issue resolved. The tasker is making the requested adjustments.';
    case 'escalated':
      return 'This task has been escalated to our support team for review.';
    case 'amendment_requested':
      return 'An amendment has been requested. Awaiting response.';
    case 'completed':
      return 'Task successfully completed! Thank you for using Taskigate.';
    case 'cancelled':
    case 'cancelled_pending_refund':
      return 'This task has been cancelled.';
    case 'disputed':
      return 'This task is under review by our support team.';
    default:
      return 'Track your task progress here.';
  }
};

const getStageTimestamp = (
  stageIndex: number, 
  statusHistory: TaskStatusHistoryEntry[] | undefined,
  createdAt: string
): string | null => {
  if (stageIndex === 0) {
    return createdAt;
  }
  
  if (!statusHistory || statusHistory.length === 0) {
    return null;
  }
  
  const stage = stages[stageIndex];
  
  for (const entry of statusHistory) {
    if (stage.statuses.includes(entry.status as TaskStatus)) {
      return entry.changed_at;
    }
  }
  
  return null;
};

export function TaskLifecycleTimeline({ status, escrowStatus, createdAt, updatedAt, statusHistory }: TaskLifecycleTimelineProps) {
  const currentStageIndex = getStageIndex(status, escrowStatus);
  const isTerminal = isTerminalStatus(status);
  
  // Check if we're in completion_requested state - show "Completed" as outlined/pending approval
  const isAwaitingApproval = status === 'completion_requested' || status === 'awaiting_review';

  const getTooltipContent = (stageIndex: number, stage: Stage) => {
    const isCompleted = stageIndex < currentStageIndex;
    const isCurrent = stageIndex === currentStageIndex;
    const timestamp = getStageTimestamp(stageIndex, statusHistory, createdAt);
    
    if (stage.key === 'posted' && timestamp) {
      const date = new Date(timestamp);
      return (
        <div className="text-center">
          <p className="font-medium">{stage.emoji} Posted</p>
          <p className="text-xs text-muted-foreground">
            {format(date, 'MMM d, yyyy')} at {format(date, 'h:mm a')}
          </p>
          <p className="text-xs text-muted-foreground">
            ({formatDistanceToNow(date, { addSuffix: true })})
          </p>
        </div>
      );
    }
    
    if (isCompleted && timestamp) {
      const date = new Date(timestamp);
      return (
        <div className="text-center">
          <p className="font-medium text-success">✓ Done!</p>
          <p className="text-xs text-muted-foreground">
            {format(date, 'MMM d, yyyy')} at {format(date, 'h:mm a')}
          </p>
        </div>
      );
    }
    
    if (isCompleted) {
      return (
        <div className="text-center">
          <p className="font-medium text-success">✓ Done!</p>
        </div>
      );
    }
    
    if (isCurrent && timestamp) {
      const date = new Date(timestamp);
      return (
        <div className="text-center">
          <p className="font-medium text-primary">{stage.emoji} Here now!</p>
          <p className="text-xs text-muted-foreground">
            Since {format(date, 'MMM d')}
          </p>
        </div>
      );
    }
    
    if (isCurrent) {
      return (
        <div className="text-center">
          <p className="font-medium text-primary">{stage.emoji} Here now!</p>
        </div>
      );
    }
    
    return (
      <div className="text-center">
        <p className="font-medium text-muted-foreground">Coming up...</p>
      </div>
    );
  };

  if (isTerminal) {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2 p-4 rounded-2xl bg-destructive/10 border-2 border-dashed border-destructive/30">
          {status === 'disputed' ? (
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-destructive/20 flex items-center justify-center animate-pulse">
                <AlertTriangle className="h-5 w-5 text-destructive" />
              </div>
              <div>
                <span className="text-sm font-bold text-destructive">Under Dispute</span>
                <p className="text-xs text-muted-foreground">We're working on it! 🔍</p>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                <XCircle className="h-5 w-5 text-muted-foreground" />
              </div>
              <div>
                <span className="text-sm font-bold text-muted-foreground">Cancelled</span>
                <p className="text-xs text-muted-foreground">Maybe next time! 👋</p>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <TooltipProvider delayDuration={200}>
      <div className="p-4 bg-muted/30 rounded-2xl space-y-4">
        {/* Connected stepper */}
        <div className="relative flex items-start justify-between">
          {/* Progress line behind - positioned at center of circles (20px from top = half of 40px circle) */}
          <div className="absolute left-5 right-5 top-5 h-0.5 bg-muted -translate-y-1/2" />
          <div 
            className="absolute left-5 top-5 h-0.5 bg-primary -translate-y-1/2 transition-all duration-700 ease-out"
            style={{ 
              width: `calc(${(currentStageIndex / (stages.length - 1)) * 100}% - 2.5rem)` 
            }}
          />
          
          {stages.map((stage, index) => {
            const isCompleted = index < currentStageIndex;
            const isCurrent = index === currentStageIndex;
            const isPending = index > currentStageIndex;
            const Icon = stage.icon;
            
            // Special case: when awaiting approval, show "Completed" stage as outlined with primary color
            const isCompletedStageAwaitingApproval = stage.key === 'completed' && isAwaitingApproval;
            
            return (
              <Tooltip key={stage.key}>
                <TooltipTrigger asChild>
                  <div className="relative z-10 flex flex-col items-center gap-2 cursor-pointer group">
                    {/* Circle indicator */}
                    <div 
                      className={cn(
                        "w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 border-2",
                        isCompleted && "bg-primary border-primary shadow-lg shadow-primary/25",
                        isCurrent && !isCompletedStageAwaitingApproval && "bg-background border-primary shadow-lg shadow-primary/20 ring-4 ring-primary/10",
                        isCompletedStageAwaitingApproval && "bg-background border-primary border-dashed shadow-lg shadow-primary/20 ring-4 ring-primary/10",
                        isPending && !isCompletedStageAwaitingApproval && "bg-background border-muted-foreground/20",
                        "group-hover:scale-110"
                      )}
                    >
                      {isCompleted ? (
                        <Check className="h-5 w-5 text-primary-foreground" />
                      ) : (
                        <Icon className={cn(
                          "h-5 w-5 transition-colors",
                          (isCurrent || isCompletedStageAwaitingApproval) ? "text-primary" : "text-muted-foreground/40"
                        )} />
                      )}
                    </div>
                    
                    {/* Label */}
                    <span 
                      className={cn(
                        "text-[10px] font-medium text-center leading-tight transition-colors whitespace-nowrap",
                        isCompleted && "text-primary font-semibold",
                        (isCurrent || isCompletedStageAwaitingApproval) && "text-foreground font-semibold",
                        isPending && !isCompletedStageAwaitingApproval && "text-muted-foreground/50"
                      )}
                    >
                      {isCompletedStageAwaitingApproval ? "Awaiting Approval" : stage.label}
                    </span>
                  </div>
                </TooltipTrigger>
                <TooltipContent side="top" className="px-3 py-2 rounded-xl">
                  {getTooltipContent(index, stage)}
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>
        
        {/* Status message */}
        <p className="text-xs text-muted-foreground text-center">
          {getProgressMessage(status, escrowStatus)}
        </p>
      </div>
    </TooltipProvider>
  );
}
