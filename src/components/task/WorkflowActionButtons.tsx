import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Play, CheckCircle, FileText, XCircle, AlertCircle, Clock } from "lucide-react";
import type { Database } from "@/integrations/supabase/types";

type TaskStatus = Database['public']['Enums']['task_status'];
type UserRole = 'client' | 'tasker';

interface WorkflowActionButtonsProps {
  taskStatus: TaskStatus;
  userRole: UserRole;
  isTaskOwner: boolean;
  isAssignedTasker: boolean;
  onStartTask?: () => void;
  onSubmitCompletion?: () => void;
  onApproveCompletion?: () => void;
  onRequestChanges?: () => void;
  onCancelTask?: () => void;
  onLeaveReview?: () => void;
  loading?: boolean;
  hasBindingResolution?: boolean;
}

export function WorkflowActionButtons({
  taskStatus,
  userRole,
  isTaskOwner,
  isAssignedTasker,
  onStartTask,
  onSubmitCompletion,
  onApproveCompletion,
  onRequestChanges,
  onCancelTask,
  onLeaveReview,
  loading = false,
  hasBindingResolution = false,
}: WorkflowActionButtonsProps) {
  // Client actions
  if (userRole === 'client' && isTaskOwner) {
    switch (taskStatus) {
      // Awaiting payment - client needs to fund escrow
      case 'assigned_not_funded':
      case 'assigned': // Legacy fallback
        return (
          <Card>
            <CardContent className="p-3">
              <p className="text-sm text-muted-foreground mb-3">
                <Clock className="w-4 h-4 inline mr-1" />
                Complete payment to secure your tasker
              </p>
              <Button
                variant="outline"
                className="w-full"
                onClick={onCancelTask}
                disabled={loading}
              >
                <XCircle className="w-4 h-4 mr-2" />
                Cancel Task
              </Button>
            </CardContent>
          </Card>
        );

      // Funded - waiting for tasker to start
      case 'assigned_funded':
      case 'funded': // Legacy fallback
        return (
          <Card>
            <CardContent className="p-3">
              <p className="text-sm text-muted-foreground mb-3">
                Waiting for tasker to start the task
              </p>
              <Button
                variant="outline"
                className="w-full"
                onClick={onCancelTask}
                disabled={loading}
              >
                <XCircle className="w-4 h-4 mr-2" />
                Cancel Task
              </Button>
            </CardContent>
          </Card>
        );

      case 'in_progress':
      case 'amendment_approved':
        return (
          <Card>
            <CardContent className="p-3">
              <p className="text-sm text-muted-foreground">
                {taskStatus === 'amendment_approved' 
                  ? "Tasker is making the requested changes. You'll be notified when they resubmit."
                  : "Task is in progress. You'll be notified when the tasker submits completion."}
              </p>
            </CardContent>
          </Card>
        );

      case 'issue_raised':
        return (
          <Card>
            <CardContent className="p-3">
              <Button
                variant="outline"
                className="w-full"
                disabled
              >
                <Clock className="w-4 h-4 mr-2" />
                Awaiting Tasker Response
              </Button>
            </CardContent>
          </Card>
        );

      case 'completion_requested':
      case 'awaiting_review':
        return (
          <Card>
            <CardContent className="p-3 space-y-2">
              <p className="text-sm text-muted-foreground mb-3">
                {hasBindingResolution 
                  ? "A binding resolution has been applied. Please approve the completed work."
                  : "Please review the completed work and approve or request changes."}
              </p>
              <Button
                className="w-full"
                onClick={onApproveCompletion}
                disabled={loading}
              >
                <CheckCircle className="w-4 h-4 mr-2" />
                Approve & Release Payment
              </Button>
              {!hasBindingResolution && (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={onRequestChanges}
                  disabled={loading}
                >
                  <AlertCircle className="w-4 h-4 mr-2" />
                  Request Changes
                </Button>
              )}
            </CardContent>
          </Card>
        );

      case 'completed':
        return (
          <Card>
            <CardContent className="p-3">
              <Button
                variant="outline"
                className="w-full"
                onClick={onLeaveReview}
                disabled={loading}
              >
                <FileText className="w-4 h-4 mr-2" />
                Leave a Review
              </Button>
            </CardContent>
          </Card>
        );

      default:
        return null;
    }
  }

  // Tasker actions
  if (userRole === 'tasker' && isAssignedTasker) {
    switch (taskStatus) {
      // Awaiting payment - tasker waits for client to fund
      case 'assigned_not_funded':
      case 'assigned': // Legacy fallback
        return (
          <Card>
            <CardContent className="p-3">
              <p className="text-sm text-muted-foreground">
                <Clock className="w-4 h-4 inline mr-1" />
                Waiting for client to complete payment. You'll be notified when funds are secured.
              </p>
            </CardContent>
          </Card>
        );

      // Funded - tasker can start
      case 'assigned_funded':
      case 'funded': // Legacy fallback
        return (
          <Card>
            <CardContent className="p-3">
              <Button
                className="w-full"
                onClick={onStartTask}
                disabled={loading}
              >
                <Play className="w-4 h-4 mr-2" />
                Start Task
              </Button>
            </CardContent>
          </Card>
        );

      case 'in_progress':
      case 'amendment_approved':
        return (
          <Card>
            <CardContent className="p-3">
              {taskStatus === 'amendment_approved' && (
                <p className="text-sm text-muted-foreground mb-3">
                  Amendment approved. Please make the requested changes and resubmit.
                </p>
              )}
              <Button
                className="w-full"
                onClick={onSubmitCompletion}
                disabled={loading}
              >
                <CheckCircle className="w-4 h-4 mr-2" />
                {taskStatus === 'amendment_approved' ? 'Resubmit Completion' : 'Submit Completion'}
              </Button>
            </CardContent>
          </Card>
        );

      case 'completion_requested':
      case 'awaiting_review':
        return (
          <Card>
            <CardContent className="p-3">
              <p className="text-sm text-muted-foreground">
                Waiting for client to review and approve your work.
              </p>
            </CardContent>
          </Card>
        );

      case 'completed':
        return (
          <Card>
            <CardContent className="p-3">
              <div className="text-center">
                <CheckCircle className="w-12 h-12 text-success mx-auto mb-2" />
                <p className="text-sm font-medium text-foreground">Task Completed!</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Payment has been released to your wallet.
                </p>
              </div>
            </CardContent>
          </Card>
        );

      default:
        return null;
    }
  }

  return null;
}
