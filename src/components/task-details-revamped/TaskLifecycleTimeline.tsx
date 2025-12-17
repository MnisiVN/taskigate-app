import { Check, Megaphone, UserCheck, Wrench, PartyPopper, AlertTriangle, XCircle, Banknote } from "lucide-react";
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
    statuses: ['assigned'],
    icon: UserCheck,
    color: 'text-emerald-500',
    bgColor: 'bg-emerald-500',
    emoji: '🤝'
  },
  { 
    key: 'funded', 
    label: 'Funded', 
    statuses: ['funded', 'in_escrow'],
    icon: Banknote,
    color: 'text-emerald-500',
    bgColor: 'bg-emerald-500',
    emoji: '💰'
  },
  { 
    key: 'in_progress', 
    label: 'In Progress', 
    statuses: ['in_progress', 'completion_requested', 'awaiting_review', 'amendment_requested', 'amendment_approved'],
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
  if (status === 'assigned' && escrowStatus === 'escrow_funded') {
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
      return 'Your task is live and waiting for taskers to submit their bids.';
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
    case 'amendment_requested':
      return 'You requested changes. Waiting for the tasker to respond.';
    case 'amendment_approved':
      return 'Changes approved. The tasker is making the requested adjustments.';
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
      <div className="space-y-2">
        {/* Playful progress steps */}
        <div className="grid grid-cols-5 w-full">
          {stages.map((stage, index) => {
            const isCompleted = index < currentStageIndex;
            const isCurrent = index === currentStageIndex;
            const isPending = index > currentStageIndex;
            const Icon = stage.icon;
            
            return (
              <Tooltip key={stage.key}>
                <TooltipTrigger asChild>
                  <div className="flex flex-col items-center gap-1 cursor-pointer group">
                    {/* Icon bubble */}
                    <div 
                      className={cn(
                        "relative w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-300 border-2",
                        isCompleted && `${stage.bgColor} border-transparent shadow-md`,
                        isCurrent && `${stage.bgColor}/20 border-current ${stage.color} animate-pulse`,
                        isPending && "bg-muted/50 border-dashed border-muted-foreground/30",
                        "group-hover:scale-110 group-hover:-rotate-3"
                      )}
                    >
                      {isCompleted ? (
                        <Check className="h-4 w-4 text-white" />
                      ) : (
                        <Icon className={cn(
                          "h-4 w-4 transition-colors",
                          isCurrent ? stage.color : "text-muted-foreground/50"
                        )} />
                      )}
                      
                      {/* Sparkle effect for current */}
                      {isCurrent && (
                        <span className="absolute -top-1 -right-1 text-[10px] animate-bounce">
                          ✨
                        </span>
                      )}
                      
                      {/* Checkmark badge for completed */}
                      {isCompleted && (
                        <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-white rounded-full flex items-center justify-center shadow-sm">
                          <Check className={cn("h-2.5 w-2.5", stage.color)} />
                        </span>
                      )}
                    </div>
                    
                    {/* Label */}
                    <span 
                      className={cn(
                        "text-[9px] font-semibold text-center leading-tight transition-colors",
                        isCompleted && stage.color,
                        isCurrent && "text-foreground",
                        isPending && "text-muted-foreground/50"
                      )}
                    >
                      {stage.label}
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
        
        {/* Fun progress bar */}
        <div className="relative h-2 bg-muted rounded-full overflow-hidden">
          <div 
            className="absolute inset-y-0 left-0 rounded-full bg-emerald-500 transition-all duration-700 ease-out"
            style={{ 
              width: `${((currentStageIndex + 1) / stages.length) * 100}%` 
            }}
          />
          {/* Animated shine effect */}
          <div 
            className="absolute inset-y-0 w-8 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-[shimmer_2s_infinite]"
            style={{ 
              left: `${((currentStageIndex + 1) / stages.length) * 100 - 10}%` 
            }}
          />
        </div>
        
        {/* Status-aware progress message */}
        <p className="text-xs text-muted-foreground text-center italic">
          {getProgressMessage(status, escrowStatus)}
        </p>
      </div>
    </TooltipProvider>
  );
}
