import { Check, Circle, Clock, AlertTriangle, XCircle } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { format, formatDistanceToNow } from "date-fns";
import type { Database } from "@/integrations/supabase/types";
import type { TaskStatusHistoryEntry } from "@/hooks/useTaskStatusHistory";

type TaskStatus = Database['public']['Enums']['task_status'];

interface TaskLifecycleTimelineProps {
  status: TaskStatus;
  createdAt: string;
  updatedAt?: string;
  statusHistory?: TaskStatusHistoryEntry[];
}

interface Stage {
  key: string;
  label: string;
  statuses: TaskStatus[];
}

const stages: Stage[] = [
  { key: 'posted', label: 'Posted', statuses: ['open'] },
  { key: 'assigned', label: 'Assigned', statuses: ['assigned', 'funded', 'in_escrow'] },
  { key: 'in_progress', label: 'In Progress', statuses: ['in_progress', 'completion_requested', 'awaiting_review', 'amendment_requested', 'amendment_approved'] },
  { key: 'completed', label: 'Completed', statuses: ['completed'] },
];

const getStageIndex = (status: TaskStatus): number => {
  for (let i = 0; i < stages.length; i++) {
    if (stages[i].statuses.includes(status)) {
      return i;
    }
  }
  return -1; // For cancelled/disputed
};

const isTerminalStatus = (status: TaskStatus): boolean => {
  return ['cancelled', 'cancelled_pending_refund', 'disputed'].includes(status);
};

// Find the timestamp when a stage was first reached
const getStageTimestamp = (
  stageIndex: number, 
  statusHistory: TaskStatusHistoryEntry[] | undefined,
  createdAt: string
): string | null => {
  if (stageIndex === 0) {
    return createdAt; // Posted stage always uses createdAt
  }
  
  if (!statusHistory || statusHistory.length === 0) {
    return null;
  }
  
  const stage = stages[stageIndex];
  
  // Find the first history entry that matches this stage
  for (const entry of statusHistory) {
    if (stage.statuses.includes(entry.status as TaskStatus)) {
      return entry.changed_at;
    }
  }
  
  return null;
};

export function TaskLifecycleTimeline({ status, createdAt, updatedAt, statusHistory }: TaskLifecycleTimelineProps) {
  const currentStageIndex = getStageIndex(status);
  const isTerminal = isTerminalStatus(status);

  const getTooltipContent = (stageIndex: number, stageKey: string) => {
    const isCompleted = stageIndex < currentStageIndex;
    const isCurrent = stageIndex === currentStageIndex;
    
    // Get actual timestamp from history
    const timestamp = getStageTimestamp(stageIndex, statusHistory, createdAt);
    
    if (stageKey === 'posted' && timestamp) {
      const date = new Date(timestamp);
      return (
        <div className="text-center">
          <p className="font-medium">Posted</p>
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
          <p className="font-medium text-success">✓ Completed</p>
          <p className="text-xs text-muted-foreground">
            {format(date, 'MMM d, yyyy')} at {format(date, 'h:mm a')}
          </p>
          <p className="text-xs text-muted-foreground">
            ({formatDistanceToNow(date, { addSuffix: true })})
          </p>
        </div>
      );
    }
    
    if (isCompleted) {
      return (
        <div className="text-center">
          <p className="font-medium text-success">✓ Completed</p>
          <p className="text-xs text-muted-foreground">Stage passed</p>
        </div>
      );
    }
    
    if (isCurrent && timestamp) {
      const date = new Date(timestamp);
      return (
        <div className="text-center">
          <p className="font-medium text-primary">● Current Stage</p>
          <p className="text-xs text-muted-foreground">
            Since {format(date, 'MMM d, yyyy')} at {format(date, 'h:mm a')}
          </p>
          <p className="text-xs text-muted-foreground">
            ({formatDistanceToNow(date, { addSuffix: true })})
          </p>
        </div>
      );
    }
    
    if (isCurrent && updatedAt) {
      const date = new Date(updatedAt);
      return (
        <div className="text-center">
          <p className="font-medium text-primary">● Current Stage</p>
          <p className="text-xs text-muted-foreground">
            Since {format(date, 'MMM d, yyyy')}
          </p>
          <p className="text-xs text-muted-foreground">
            ({formatDistanceToNow(date, { addSuffix: true })})
          </p>
        </div>
      );
    }
    
    if (isCurrent) {
      return (
        <div className="text-center">
          <p className="font-medium text-primary">● Current Stage</p>
        </div>
      );
    }
    
    return (
      <div className="text-center">
        <p className="font-medium text-muted-foreground">○ Pending</p>
        <p className="text-xs text-muted-foreground">Not yet reached</p>
      </div>
    );
  };

  // For disputed/cancelled, show special state
  if (isTerminal) {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Clock className="h-4 w-4" />
          <span>Task Lifecycle</span>
        </div>
        <div className="flex items-center gap-2 p-3 rounded-xl bg-destructive/10 border border-destructive/20">
          {status === 'disputed' ? (
            <>
              <AlertTriangle className="h-5 w-5 text-destructive" />
              <span className="text-sm font-medium text-destructive">Task Under Dispute</span>
            </>
          ) : (
            <>
              <XCircle className="h-5 w-5 text-muted-foreground" />
              <span className="text-sm font-medium text-muted-foreground">Task Cancelled</span>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <TooltipProvider delayDuration={200}>
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Clock className="h-4 w-4" />
          <span>Task Lifecycle</span>
        </div>
        
        <div className="relative">
          {/* Progress bar background */}
          <div className="absolute top-4 left-4 right-4 h-0.5 bg-border" />
          
          {/* Progress bar fill */}
          <div 
            className="absolute top-4 left-4 h-0.5 bg-primary transition-all duration-500"
            style={{ 
              width: `calc(${(currentStageIndex / (stages.length - 1)) * 100}% - 32px)` 
            }}
          />
          
          {/* Stage indicators */}
          <div className="relative flex justify-between">
            {stages.map((stage, index) => {
              const isCompleted = index < currentStageIndex;
              const isCurrent = index === currentStageIndex;
              const isPending = index > currentStageIndex;
              
              return (
                <Tooltip key={stage.key}>
                  <TooltipTrigger asChild>
                    <div className="flex flex-col items-center cursor-pointer">
                      {/* Circle indicator */}
                      <div 
                        className={`
                          relative z-10 flex items-center justify-center w-8 h-8 rounded-full border-2 transition-all
                          ${isCompleted ? 'bg-primary border-primary' : ''}
                          ${isCurrent ? 'bg-primary/20 border-primary' : ''}
                          ${isPending ? 'bg-background border-border' : ''}
                        `}
                      >
                        {isCompleted ? (
                          <Check className="h-4 w-4 text-primary-foreground" />
                        ) : isCurrent ? (
                          <Circle className="h-3 w-3 fill-primary text-primary" />
                        ) : (
                          <Circle className="h-3 w-3 text-muted-foreground/50" />
                        )}
                      </div>
                      
                      {/* Label */}
                      <span 
                        className={`
                          mt-2 text-xs font-medium text-center
                          ${isCompleted || isCurrent ? 'text-foreground' : 'text-muted-foreground'}
                        `}
                      >
                        {stage.label}
                      </span>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="px-3 py-2">
                    {getTooltipContent(index, stage.key)}
                  </TooltipContent>
                </Tooltip>
              );
            })}
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}
