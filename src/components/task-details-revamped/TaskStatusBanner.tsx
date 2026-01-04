import { Clock, Eye, Shield, CheckCircle2, AlertCircle, FileText, Gavel, Scale } from "lucide-react";
import { format } from "date-fns";

interface ResolvedAmendment {
  id: string;
  marketplace_decision: string | null;
  marketplace_decided_at: string | null;
  issue_type?: string | null;
  proposed_refund?: number | null;
  proposed_days_to_inspect?: number | null;
  proposed_changes?: string | null;
}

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
  resolvedAmendment?: ResolvedAmendment | null;
  hasActiveEscalation?: boolean;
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
  resolvedAmendment,
  hasActiveEscalation
}: TaskStatusBannerProps) => {
  const getStatusConfig = () => {
    // RESOLVED ESCALATION - show outcome regardless of current task status
    // (the task status may move back to awaiting_review / amendment_approved after support decides)
    if (resolvedAmendment?.marketplace_decision) {
      const isApproved = resolvedAmendment.marketplace_decision.includes('approved');
      const isDenied = resolvedAmendment.marketplace_decision.includes('denied');
      const decidedAt = resolvedAmendment.marketplace_decided_at
        ? format(new Date(resolvedAmendment.marketplace_decided_at), "MMM d, yyyy")
        : null;

      if (isApproved) {
        return {
          dotColor: "bg-emerald-500",
          textColor: "text-emerald-600 dark:text-emerald-400",
          title: "Issue Resolved — Approved",
          subtitle: <>
              <Scale className="h-3 w-3 flex-shrink-0 mt-0.5" />
              <span>Support reviewed and approved the issue request{decidedAt ? ` on ${decidedAt}` : ''}. The agreed resolution is being applied.</span>
            </>
        };
      }

      if (isDenied) {
        return {
          dotColor: "bg-amber-500",
          textColor: "text-amber-600 dark:text-amber-400",
          title: "Issue Resolved — Denied",
          subtitle: <>
              <Scale className="h-3 w-3 flex-shrink-0 mt-0.5" />
              <span>Support reviewed and did not approve the issue request{decidedAt ? ` on ${decidedAt}` : ''}. Work continues as originally agreed.</span>
            </>
        };
      }

      // Generic resolved
      return {
        dotColor: "bg-blue-500",
        textColor: "text-blue-600 dark:text-blue-400",
        title: "Issue Resolved",
        subtitle: <>
            <Scale className="h-3 w-3 flex-shrink-0 mt-0.5" />
            <span>Support has reviewed and resolved this escalation{decidedAt ? ` on ${decidedAt}` : ''}.</span>
          </>
      };
    }

    // ESCALATED STATUS - still pending review by support
    if (status === "escalated" || hasActiveEscalation) {
      return {
        dotColor: "bg-purple-500",
        textColor: "text-purple-600 dark:text-purple-400",
        title: "Under Review by Support",
        subtitle: <>
            <Scale className="h-3 w-3 flex-shrink-0 mt-0.5" />
            <span>This issue has been escalated to our support team. We aim to review and resolve within 48 hours.</span>
          </>
      };
    }

    // OPEN STATUS
    if (status === "open") {
      if (isTaskOwner) {
        return {
          dotColor: "bg-primary",
          textColor: "text-primary",
          title: "Receiving Offers",
          subtitle: <>
              <Eye className="h-3 w-3 flex-shrink-0 mt-0.5" />
              <span>{bidCount} {bidCount === 1 ? "offer" : "offers"} received — Taskers are reviewing your task and preparing competitive offers for you.</span>
            </>
        };
      }
      return {
        dotColor: "bg-blue-500",
        textColor: "text-blue-600 dark:text-blue-400",
        title: "Open for Offers",
        subtitle: <>
            <Eye className="h-3 w-3 flex-shrink-0 mt-0.5" />
            <span>{bidCount} {bidCount === 1 ? "offer" : "offers"} received — Submit your offer now to be considered for this task.</span>
          </>
      };
    }

    // ASSIGNED NOT FUNDED - AWAITING PAYMENT
    if (status === "assigned_not_funded" || (status === "assigned" && escrowStatus === "pending_deposit")) {
      if (isTaskOwner) {
        return {
          dotColor: "bg-orange-500",
          textColor: "text-orange-600 dark:text-orange-400",
          title: "Awaiting Your Payment",
          subtitle: <>
              <Clock className="h-3 w-3 flex-shrink-0 mt-0.5" />
              <span>Complete payment to secure your tasker. Funds are held safely in escrow until the job is done.</span>
            </>
        };
      }
      return {
        dotColor: "bg-orange-500",
        textColor: "text-orange-600 dark:text-orange-400",
        title: "Awaiting Payment",
        subtitle: <>
            <Clock className="h-3 w-3 flex-shrink-0 mt-0.5" />
            <span>Payment is being completed. Once secured, you can start working on this task.</span>
          </>
      };
    }

    // FUNDED / READY TO START
    if (status === "assigned_funded" || status === "funded" || (status === "assigned" && escrowStatus === "escrow_funded")) {
      return {
        dotColor: "bg-indigo-500",
        textColor: "text-indigo-600 dark:text-indigo-400",
        title: "Ready to Start",
        subtitle: <>
            <Shield className="h-3 w-3 flex-shrink-0 mt-0.5 text-emerald-500" />
            <span>Payment secured in escrow — Your funds are protected and will only be released when work is approved.</span>
          </>
      };
    }

    // IN PROGRESS
    if (status === "in_progress") {
      return {
        dotColor: "bg-indigo-500",
        textColor: "text-indigo-600 dark:text-indigo-400",
        title: "In Progress",
        subtitle: <>
            <Shield className="h-3 w-3 flex-shrink-0 mt-0.5 text-emerald-500" />
            <span>Work is underway. Payment remains safely held in escrow until job completion is confirmed.</span>
          </>
      };
    }

    // AWAITING REVIEW / COMPLETION REQUESTED
    if (status === "awaiting_review" || status === "completion_requested") {
      if (hasPendingAmendment) {
        return {
          dotColor: "bg-rose-500",
          textColor: "text-rose-600 dark:text-rose-400",
          title: "Issue Raised",
          subtitle: <>
              <FileText className="h-3 w-3 flex-shrink-0 mt-0.5" />
              <span>Your issue has been sent. The tasker will review and respond shortly.</span>
            </>
        };
      }
      if (isTaskOwner) {
        return {
          dotColor: "bg-orange-500",
          textColor: "text-orange-600 dark:text-orange-400",
          title: "Awaiting Your Review",
          subtitle: autoApprovalTimer ? <>
              
              <span>Review completed work before auto-approval in {autoApprovalTimer}. You can approve, request changes, or raise a concern.</span>
            </> : <>
              <CheckCircle2 className="h-3 w-3 flex-shrink-0 mt-0.5" />
              <span>The tasker has submitted their work. Please review and approve if satisfied, or raise an issue.</span>
            </>
        };
      }
      return {
        dotColor: "bg-orange-500",
        textColor: "text-orange-600 dark:text-orange-400",
        title: "Awaiting Client Review",
        subtitle: <>
            
            <span>Your work has been submitted and is being reviewed — payment will be released upon approval.</span>
          </>
      };
    }

    // ISSUE RAISED (issue_raised)
    if (status === "issue_raised") {
      if (isAssignedTasker) {
        return {
          dotColor: "bg-rose-500",
          textColor: "text-rose-600 dark:text-rose-400",
          title: "Issue Raised",
          subtitle: <>
              <AlertCircle className="h-3 w-3 flex-shrink-0 mt-0.5" />
              <span>The client has raised an issue. Review the details and respond to continue.</span>
            </>
        };
      }
      return {
        dotColor: "bg-rose-500",
        textColor: "text-rose-600 dark:text-rose-400",
        title: "Issue Raised",
        subtitle: <>
            <FileText className="h-3 w-3 flex-shrink-0 mt-0.5" />
            <span>Your issue has been sent to the tasker. They will review and respond shortly.</span>
          </>
      };
    }

    // ISSUE APPROVED (amendment_approved)
    if (status === "amendment_approved") {
      return {
        dotColor: "bg-teal-500",
        textColor: "text-teal-600 dark:text-teal-400",
        title: "Issue Resolved",
        subtitle: <>
            <CheckCircle2 className="h-3 w-3 flex-shrink-0 mt-0.5" />
            <span>The issue has been resolved. The tasker is now making the agreed adjustments.</span>
          </>
      };
    }

    // DISPUTED
    if (status === "disputed") {
      return {
        dotColor: "bg-red-500",
        textColor: "text-red-600 dark:text-red-400",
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
        dotColor: "bg-emerald-500",
        textColor: "text-emerald-600 dark:text-emerald-400",
        title: "Task Completed",
        subtitle: <>
            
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
            <span>{status === "cancelled_pending_refund" ? "This task has been cancelled. Your refund is being processed and will arrive within 3-5 business days." : "This task has been cancelled. If you have any questions, please contact our support team."}</span>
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