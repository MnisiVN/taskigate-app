import { Clock, Eye, Shield, Timer, CheckCircle2, AlertCircle, FileText, Gavel } from "lucide-react";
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
  hasPendingAmendment
}: TaskStatusBannerProps) => {
  const getStatusConfig = () => {
    // OPEN STATUS
    if (status === "open") {
      if (isTaskOwner) {
        return {
          dotColor: "bg-primary",
          textColor: "text-primary",
          title: "Receiving Bids",
          subtitle: <>
              <Eye className="h-3 w-3 flex-shrink-0 mt-0.5" />
              <span>{bidCount} {bidCount === 1 ? "bid" : "bids"} received — Taskers are reviewing your task and preparing competitive offers for you.</span>
            </>
        };
      }
      return {
        dotColor: "bg-primary",
        textColor: "text-primary",
        title: "Open for Bids",
        subtitle: <>
            <Eye className="h-3 w-3 flex-shrink-0 mt-0.5" />
            <span>{bidCount} {bidCount === 1 ? "bid" : "bids"} received — Submit your bid now to be considered for this task.</span>
          </>
      };
    }

    // ASSIGNED - AWAITING PAYMENT
    if (status === "assigned" && escrowStatus === "pending_deposit") {
      if (isTaskOwner) {
        return {
          dotColor: "bg-warning",
          textColor: "text-warning",
          title: "Awaiting Your Payment",
          subtitle: <>
              <Clock className="h-3 w-3 flex-shrink-0 mt-0.5" />
              <span>Complete payment to secure your tasker. Funds are held safely in escrow until the job is done.</span>
            </>
        };
      }
      return {
        dotColor: "bg-warning",
        textColor: "text-warning",
        title: "Awaiting Payment",
        subtitle: <>
            <Clock className="h-3 w-3 flex-shrink-0 mt-0.5" />
            <span>The client is completing payment. Once secured, you can start working on this task.</span>
          </>
      };
    }

    // FUNDED / READY TO START
    if (status === "funded" || status === "assigned" && escrowStatus === "escrow_funded") {
      return {
        dotColor: "bg-success",
        textColor: "text-success",
        title: "Ready to Start",
        subtitle: <>
            <Shield className="h-3 w-3 flex-shrink-0 mt-0.5 text-success" />
            <span>Payment secured in escrow — Your funds are protected and will only be released when work is approved.</span>
          </>
      };
    }

    // IN PROGRESS
    if (status === "in_progress") {
      return {
        dotColor: "bg-primary",
        textColor: "text-primary",
        title: "In Progress",
        subtitle: <>
            <Shield className="h-3 w-3 flex-shrink-0 mt-0.5 text-success" />
            <span>Work is underway. Payment remains safely held in escrow until job completion is confirmed.</span>
          </>
      };
    }

    // AWAITING REVIEW / COMPLETION REQUESTED
    if (status === "awaiting_review" || status === "completion_requested") {
      if (hasPendingAmendment) {
        return {
          dotColor: "bg-warning",
          textColor: "text-warning",
          title: "Amendment Requested",
          subtitle: <>
              <FileText className="h-3 w-3 flex-shrink-0 mt-0.5" />
              <span>Your change request has been sent. The tasker will review and respond shortly.</span>
            </>
        };
      }
      if (isTaskOwner) {
        return {
          dotColor: "bg-warning",
          textColor: "text-warning",
          title: "Awaiting Your Review",
          subtitle: autoApprovalTimer ? <>
              <Timer className="h-3 w-3 flex-shrink-0 mt-0.5" />
              <span>Review completed work before auto-approval in {autoApprovalTimer}. You can approve, request changes, or raise a concern.</span>
            </> : <>
              <CheckCircle2 className="h-3 w-3 flex-shrink-0 mt-0.5" />
              <span>The tasker has submitted their work. Please review and approve if satisfied, or request amendments.</span>
            </>
        };
      }
      return {
        dotColor: "bg-warning",
        textColor: "text-warning",
        title: "Awaiting Client Review",
        subtitle: <>
            <Clock className="h-3 w-3 flex-shrink-0 mt-0.5" />
            <span>Your work has been submitted. The client is reviewing it — payment will be released upon approval.</span>
          </>
      };
    }

    // AMENDMENT REQUESTED
    if (status === "amendment_requested") {
      if (isAssignedTasker) {
        return {
          dotColor: "bg-warning",
          textColor: "text-warning",
          title: "Amendment Requested",
          subtitle: <>
              <AlertCircle className="h-3 w-3 flex-shrink-0 mt-0.5" />
              <span>The client has requested some changes. Review their feedback and respond to continue.</span>
            </>
        };
      }
      return {
        dotColor: "bg-warning",
        textColor: "text-warning",
        title: "Amendment Requested",
        subtitle: <>
            <FileText className="h-3 w-3 flex-shrink-0 mt-0.5" />
            <span>Your change request has been sent to the tasker. They will review and respond shortly.</span>
          </>
      };
    }

    // AMENDMENT APPROVED
    if (status === "amendment_approved") {
      return {
        dotColor: "bg-success",
        textColor: "text-success",
        title: "Amendment Approved",
        subtitle: <>
            <CheckCircle2 className="h-3 w-3 flex-shrink-0 mt-0.5" />
            <span>Changes have been agreed upon. The tasker is now making the requested adjustments.</span>
          </>
      };
    }

    // DISPUTED
    if (status === "disputed") {
      return {
        dotColor: "bg-destructive",
        textColor: "text-destructive",
        title: "Dispute Opened",
        subtitle: <>
            <Gavel className="h-3 w-3 flex-shrink-0 mt-0.5" />
            <span>Our support team is reviewing this case. We aim to resolve disputes within 48 hours.</span>
          </>
      };
    }

    // COMPLETED
    if (status === "completed") {
      return {
        dotColor: "bg-muted-foreground",
        textColor: "text-muted-foreground",
        title: "Task Completed",
        subtitle: <>
            <CheckCircle2 className="h-3 w-3 flex-shrink-0 mt-0.5" />
            <span>Task successfully completed! Payment has been released to the tasker. Thank you for using Taskigate.</span>
          </>
      };
    }

    // CANCELLED
    if (status === "cancelled" || status === "cancelled_pending_refund") {
      return {
        dotColor: "bg-muted-foreground",
        textColor: "text-muted-foreground",
        title: status === "cancelled_pending_refund" ? "Cancelled - Refund Pending" : "Cancelled",
        subtitle: <>
            <AlertCircle className="h-3 w-3 flex-shrink-0 mt-0.5" />
            <span>{status === "cancelled_pending_refund" 
              ? "This task has been cancelled. Your refund is being processed and will arrive within 3-5 business days."
              : "This task has been cancelled. If you have any questions, please contact our support team."}</span>
          </>
      };
    }

    // DEFAULT
    return {
      dotColor: "bg-muted-foreground",
      textColor: "text-muted-foreground",
      title: status.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase()),
      subtitle: null
    };
  };
  const config = getStatusConfig();
  return <div>
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className={`w-2 h-2 ${config.dotColor} rounded-full animate-pulse`}></div>
          <span className={`text-sm font-bold ${config.textColor}`}>{config.title}</span>
        </div>
        
      </div>
      {config.subtitle && <div className="mt-1 text-xs text-muted-foreground flex items-start space-x-2">
          {config.subtitle}
        </div>}
    </div>;
};
