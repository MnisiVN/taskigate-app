import { format } from "date-fns";
import { Scale, CheckCircle2, XCircle, Clock, RefreshCw, Percent, FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { getIssueTypeConfig } from "@/lib/issueTypes";

interface Amendment {
  id: string;
  status: string;
  issue_type?: string | null;
  marketplace_decision: string | null;
  marketplace_decided_at: string | null;
  proposed_refund?: number | null;
  proposed_days_to_inspect?: number | null;
  proposed_changes?: string | null;
  reason_details?: string;
  escalated_at?: string | null;
}

interface EscalationResolutionCardProps {
  amendment: Amendment;
}

export const EscalationResolutionCard = ({ amendment }: EscalationResolutionCardProps) => {
  const isApproved = amendment.marketplace_decision?.includes('approved');
  const isDenied = amendment.marketplace_decision?.includes('denied');
  const issueConfig = getIssueTypeConfig(amendment);
  
  const decidedAt = amendment.marketplace_decided_at 
    ? format(new Date(amendment.marketplace_decided_at), "MMM d, yyyy 'at' h:mm a")
    : null;
  
  const escalatedAt = amendment.escalated_at
    ? format(new Date(amendment.escalated_at), "MMM d, yyyy 'at' h:mm a")
    : null;

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      {/* Header */}
      <div className={`px-4 py-3 flex items-center justify-between ${
        isApproved 
          ? 'bg-emerald-500/10 border-b border-emerald-500/20' 
          : isDenied 
            ? 'bg-amber-500/10 border-b border-amber-500/20'
            : 'bg-blue-500/10 border-b border-blue-500/20'
      }`}>
        <div className="flex items-center gap-2">
          <Scale className={`h-4 w-4 ${
            isApproved 
              ? 'text-emerald-600 dark:text-emerald-400' 
              : isDenied 
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-blue-600 dark:text-blue-400'
          }`} />
          <span className="font-medium text-sm">Escalation Resolution</span>
        </div>
        <Badge 
          variant="outline" 
          className={`text-xs ${
            isApproved 
              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30' 
              : isDenied 
                ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30'
                : 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/30'
          }`}
        >
          {isApproved ? 'Approved' : isDenied ? 'Denied' : 'Resolved'}
        </Badge>
      </div>

      {/* Content */}
      <div className="p-4 space-y-4">
        {/* Decision outcome */}
        <div className="flex items-start gap-3">
          {isApproved ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-500 mt-0.5 flex-shrink-0" />
          ) : isDenied ? (
            <XCircle className="h-5 w-5 text-amber-500 mt-0.5 flex-shrink-0" />
          ) : (
            <Scale className="h-5 w-5 text-blue-500 mt-0.5 flex-shrink-0" />
          )}
          <div>
            <p className="text-sm font-medium text-foreground">
              {isApproved 
                ? "Support approved the issue request" 
                : isDenied 
                  ? "Support did not approve the issue request"
                  : "Support has resolved this escalation"}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {isApproved 
                ? "The requested resolution has been applied to this task."
                : isDenied 
                  ? "The original work was found satisfactory. The task will continue as agreed."
                  : "A decision has been made regarding this escalation."}
            </p>
          </div>
        </div>

        {/* Issue type */}
        <div className="flex items-center gap-2 text-sm">
          <issueConfig.icon className="h-4 w-4 text-muted-foreground" />
          <span className="text-muted-foreground">Issue type:</span>
          <span className="font-medium">{issueConfig.label}</span>
        </div>

        {/* Support decision / notes */}
        {amendment.marketplace_decision && (
          <div className="rounded-lg border border-border bg-muted/30 p-3">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground uppercase tracking-wide">
              <FileText className="h-3.5 w-3.5" />
              <span>Support decision</span>
            </div>
            <p className="mt-2 text-sm text-foreground whitespace-pre-line">
              {amendment.marketplace_decision}
            </p>
          </div>
        )}

        {/* Resolution details based on issue type */}
        {isApproved && (
          <div className="bg-muted/50 rounded-lg p-3 space-y-2">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Resolution Applied</p>
            
            {amendment.proposed_refund && amendment.proposed_refund > 0 && (
              <div className="flex items-center gap-2 text-sm">
                <Percent className="h-4 w-4 text-emerald-500" />
                <span>Discount: <span className="font-medium">R{amendment.proposed_refund.toFixed(2)}</span></span>
              </div>
            )}
            
            {amendment.proposed_days_to_inspect && amendment.proposed_days_to_inspect > 0 && (
              <div className="flex items-center gap-2 text-sm">
                <Clock className="h-4 w-4 text-emerald-500" />
                <span>Extended inspection: <span className="font-medium">{amendment.proposed_days_to_inspect} days</span></span>
              </div>
            )}
            
            {amendment.proposed_changes && (
              <div className="flex items-start gap-2 text-sm">
                <RefreshCw className="h-4 w-4 text-emerald-500 mt-0.5" />
                <span>Rework required: <span className="font-medium">{amendment.proposed_changes}</span></span>
              </div>
            )}
          </div>
        )}

        {/* Timeline */}
        <div className="border-t border-border pt-3 space-y-1.5">
          {escalatedAt && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" />
              <span>Escalated: {escalatedAt}</span>
            </div>
          )}
          {decidedAt && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Scale className="h-3 w-3" />
              <span>Decided: {decidedAt}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
