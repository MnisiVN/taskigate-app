import { Clock, Eye, Shield, CreditCard, Timer, CheckCircle2, AlertCircle, FileText, Gavel } from "lucide-react";
import { Card } from "@/components/ui/card";

interface TaskStatusBannerProps {
  status: string;
  escrowStatus?: string;
  timeAgo: string;
  bidCount: number;
  isTaskOwner: boolean;
  isAssignedTasker: boolean;
  autoApprovalTimer?: string;
  hasPendingAmendment?: boolean;
  completionRequestedAt?: string;
}

export const TaskStatusBanner = ({
  status,
  escrowStatus,
  timeAgo,
  bidCount,
  isTaskOwner,
  isAssignedTasker,
  autoApprovalTimer,
  hasPendingAmendment,
}: TaskStatusBannerProps) => {
  const getStatusConfig = () => {
    // OPEN STATUS
    if (status === "open") {
      if (isTaskOwner) {
        return {
          bgColor: "bg-primary/10",
          borderColor: "border-primary/20",
          dotColor: "bg-primary",
          textColor: "text-primary",
          title: "Receiving Bids",
          subtitle: (
            <span>
              <Eye className="inline h-3 w-3 mr-1" />
              {bidCount} {bidCount === 1 ? "bid" : "bids"} received
            </span>
          ),
        };
      }
      return {
        bgColor: "bg-primary/5",
        borderColor: "border-primary/20",
        dotColor: "bg-primary",
        textColor: "text-primary",
        title: "Open for Bids",
        subtitle: (
          <span>
            <Eye className="inline h-3 w-3 mr-1" />
            {bidCount} {bidCount === 1 ? "bid" : "bids"} received
          </span>
        ),
      };
    }

    // ASSIGNED - AWAITING PAYMENT
    if (status === "assigned" && escrowStatus === "pending_deposit") {
      if (isTaskOwner) {
        return {
          bgColor: "bg-warning/10",
          borderColor: "border-warning/20",
          dotColor: "bg-warning",
          textColor: "text-warning",
          title: "Awaiting Your Payment",
          subtitle: (
            <span>
              <Clock className="inline h-3 w-3 mr-1" />
              Pay now to secure your tasker
            </span>
          ),
        };
      }
      return {
        bgColor: "bg-warning/10",
        borderColor: "border-warning/20",
        dotColor: "bg-warning",
        textColor: "text-warning",
        title: "Awaiting Payment",
        subtitle: (
          <span>
            <Clock className="inline h-3 w-3 mr-1" />
            Tasker will begin work once client payment is secured
          </span>
        ),
      };
    }

    // FUNDED / READY TO START
    if (status === "funded" || (status === "assigned" && escrowStatus === "escrow_funded")) {
      return {
        bgColor: "bg-success/5",
        borderColor: "border-success/20",
        dotColor: "bg-success",
        textColor: "text-success",
        title: "Ready to Start",
        subtitle: (
          <span>
            <Shield className="inline h-3 w-3 mr-1 text-success" />
            Client payment is safely held in escrow
          </span>
        ),
      };
    }

    // IN PROGRESS
    if (status === "in_progress") {
      return {
        bgColor: "bg-primary/5",
        borderColor: "border-primary/20",
        dotColor: "bg-primary",
        textColor: "text-primary",
        title: "In Progress",
        subtitle: (
          <span>
            <Shield className="inline h-3 w-3 mr-1 text-success" />
            Client payment is safely held in escrow
          </span>
        ),
      };
    }

    // AWAITING REVIEW / COMPLETION REQUESTED
    if (status === "awaiting_review" || status === "completion_requested") {
      if (hasPendingAmendment) {
        return {
          bgColor: "bg-warning/10",
          borderColor: "border-warning/20",
          dotColor: "bg-warning",
          textColor: "text-warning",
          title: "Amendment Requested",
          subtitle: (
            <span>
              <FileText className="inline h-3 w-3 mr-1" />
              Waiting for tasker response
            </span>
          ),
        };
      }
      if (isTaskOwner) {
        return {
          bgColor: "bg-warning/10",
          borderColor: "border-warning/20",
          dotColor: "bg-warning",
          textColor: "text-warning",
          title: "Awaiting Your Review",
          subtitle: autoApprovalTimer ? (
            <span>
              <Timer className="inline h-3 w-3 mr-1" />
              Auto-approves in {autoApprovalTimer}
            </span>
          ) : (
            <span>
              <CheckCircle2 className="inline h-3 w-3 mr-1" />
              Tasker has marked the job as complete
            </span>
          ),
        };
      }
      return {
        bgColor: "bg-warning/10",
        borderColor: "border-warning/20",
        dotColor: "bg-warning",
        textColor: "text-warning",
        title: "Awaiting Client Review",
        subtitle: (
          <span>
            <Clock className="inline h-3 w-3 mr-1" />
            Waiting for client to approve your work
          </span>
        ),
      };
    }

    // AMENDMENT REQUESTED
    if (status === "amendment_requested") {
      if (isAssignedTasker) {
        return {
          bgColor: "bg-warning/10",
          borderColor: "border-warning/20",
          dotColor: "bg-warning",
          textColor: "text-warning",
          title: "Amendment Requested",
          subtitle: (
            <span>
              <AlertCircle className="inline h-3 w-3 mr-1" />
              Client has requested changes to the task
            </span>
          ),
        };
      }
      return {
        bgColor: "bg-warning/10",
        borderColor: "border-warning/20",
        dotColor: "bg-warning",
        textColor: "text-warning",
        title: "Amendment Requested",
        subtitle: (
          <span>
            <FileText className="inline h-3 w-3 mr-1" />
            Waiting for tasker response
          </span>
        ),
      };
    }

    // AMENDMENT APPROVED
    if (status === "amendment_approved") {
      return {
        bgColor: "bg-success/5",
        borderColor: "border-success/20",
        dotColor: "bg-success",
        textColor: "text-success",
        title: "Amendment Approved",
        subtitle: (
          <span>
            <CheckCircle2 className="inline h-3 w-3 mr-1" />
            The task price has been adjusted
          </span>
        ),
      };
    }

    // DISPUTED
    if (status === "disputed") {
      return {
        bgColor: "bg-destructive/10",
        borderColor: "border-destructive/20",
        dotColor: "bg-destructive",
        textColor: "text-destructive",
        title: "Dispute Opened",
        subtitle: (
          <span>
            <Gavel className="inline h-3 w-3 mr-1" />
            This task is under review by our team
          </span>
        ),
      };
    }

    // COMPLETED
    if (status === "completed") {
      return {
        bgColor: "bg-muted",
        borderColor: "border-border",
        dotColor: "bg-muted-foreground",
        textColor: "text-muted-foreground",
        title: "Completed",
        subtitle: (
          <span>
            <CheckCircle2 className="inline h-3 w-3 mr-1" />
            Task has been completed and payment released
          </span>
        ),
      };
    }

    // CANCELLED
    if (status === "cancelled" || status === "cancelled_pending_refund") {
      return {
        bgColor: "bg-muted",
        borderColor: "border-border",
        dotColor: "bg-muted-foreground",
        textColor: "text-muted-foreground",
        title: status === "cancelled_pending_refund" ? "Cancelled - Refund Pending" : "Cancelled",
        subtitle: (
          <span>
            <AlertCircle className="inline h-3 w-3 mr-1" />
            This task has been cancelled
          </span>
        ),
      };
    }

    // DEFAULT
    return {
      bgColor: "bg-muted",
      borderColor: "border-border",
      dotColor: "bg-muted-foreground",
      textColor: "text-muted-foreground",
      title: status.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase()),
      subtitle: null,
    };
  };

  const config = getStatusConfig();

  return (
    <Card className={`${config.bgColor} ${config.borderColor} border`}>
      <div className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className={`w-2 h-2 ${config.dotColor} rounded-full animate-pulse`}></div>
            <span className={`text-sm font-medium ${config.textColor}`}>{config.title}</span>
          </div>
          <span className="text-xs text-muted-foreground">{timeAgo}</span>
        </div>
        {config.subtitle && (
          <div className="mt-2 text-xs text-foreground">
            {config.subtitle}
          </div>
        )}
      </div>
    </Card>
  );
};
