import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Check, X, DollarSign, RefreshCw, Clock, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface IssueResponseSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  response: string;
  onResponseChange: (response: string) => void;
  onAccept: () => void;
  onDecline: () => void;
  isSubmitting: boolean;
  issue?: {
    issueType?: string;
    reasonCategory?: string;
    reasonDetails?: string;
    proposedRefund?: number;
    proposedDaysToDeliver?: number;
    proposedDaysToInspect?: number;
    proposedChanges?: string;
    attachments?: string[];
  } | null;
}

const ISSUE_TYPE_LABELS: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  discount: { label: "Discount Request", icon: DollarSign, color: "text-amber-600" },
  rework: { label: "Rework Request", icon: RefreshCw, color: "text-blue-600" },
  extend_inspection: { label: "Inspection Extension", icon: Clock, color: "text-purple-600" },
};

const REASON_LABELS: Record<string, string> = {
  quality_issues: "Quality Issues",
  incomplete_work: "Incomplete Work",
  scope_mismatch: "Scope Mismatch",
  missed_deadline: "Missed Deadline",
  missing_documentation: "Missing Documentation",
  other: "Other",
  // Legacy reason categories
  missing_deliverables: "Missing or Low-Quality Deliverables",
  no_proof: "No Proof / Can't Access Files",
  missing_coc: "Missing Certificate/Warranty",
};

export const IssueResponseSheet = ({
  open,
  onOpenChange,
  response,
  onResponseChange,
  onAccept,
  onDecline,
  isSubmitting,
  issue,
}: IssueResponseSheetProps) => {
  const issueTypeInfo = issue?.issueType ? ISSUE_TYPE_LABELS[issue.issueType] : null;
  const IssueIcon = issueTypeInfo?.icon || AlertCircle;

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[90vh]">
        <DrawerHeader className="pb-2">
          <DrawerTitle>Respond to Issue</DrawerTitle>
        </DrawerHeader>
        
        <div className="px-4 pb-6 space-y-4 overflow-y-auto">
          {/* Issue Summary */}
          {issue && (
            <div className="bg-muted/50 rounded-lg p-4 space-y-3">
              {/* Issue Type Badge */}
              {issueTypeInfo && (
                <div className="flex items-center gap-2">
                  <IssueIcon className={cn("h-4 w-4", issueTypeInfo.color)} />
                  <Badge variant="secondary" className="font-normal">
                    {issueTypeInfo.label}
                  </Badge>
                </div>
              )}

              {/* Reason */}
              {issue.reasonCategory && (
                <div>
                  <p className="text-xs text-muted-foreground">Issue</p>
                  <p className="text-sm font-medium">
                    {REASON_LABELS[issue.reasonCategory] || issue.reasonCategory}
                  </p>
                </div>
              )}

              {/* Details */}
              {issue.reasonDetails && (
                <div>
                  <p className="text-xs text-muted-foreground">Client's description</p>
                  <p className="text-sm">{issue.reasonDetails}</p>
                </div>
              )}

              <Separator />

              {/* Proposed Resolution */}
              <div>
                <p className="text-xs text-muted-foreground mb-2">Proposed Resolution</p>
                
                {issue.issueType === 'discount' && issue.proposedRefund !== undefined && (
                  <div className="flex items-center gap-2 text-sm">
                    <DollarSign className="h-4 w-4 text-amber-600" />
                    <span>Discount of <strong>R{issue.proposedRefund.toFixed(2)}</strong></span>
                  </div>
                )}

                {issue.issueType === 'rework' && (
                  <div className="space-y-1">
                    {issue.proposedDaysToDeliver && (
                      <div className="flex items-center gap-2 text-sm">
                        <RefreshCw className="h-4 w-4 text-blue-600" />
                        <span><strong>{issue.proposedDaysToDeliver}</strong> days to fix</span>
                      </div>
                    )}
                    {issue.proposedDaysToInspect && (
                      <div className="flex items-center gap-2 text-sm">
                        <Clock className="h-4 w-4 text-purple-600" />
                        <span><strong>{issue.proposedDaysToInspect}</strong> days to review</span>
                      </div>
                    )}
                  </div>
                )}

                {issue.issueType === 'extend_inspection' && issue.proposedDaysToInspect && (
                  <div className="flex items-center gap-2 text-sm">
                    <Clock className="h-4 w-4 text-purple-600" />
                    <span>Extend inspection by <strong>{issue.proposedDaysToInspect}</strong> days</span>
                  </div>
                )}

                {/* Legacy: Just refund amount */}
                {!issue.issueType && issue.proposedRefund !== undefined && issue.proposedRefund > 0 && (
                  <div className="flex items-center gap-2 text-sm">
                    <DollarSign className="h-4 w-4 text-amber-600" />
                    <span>Refund of <strong>R{issue.proposedRefund.toFixed(2)}</strong></span>
                  </div>
                )}
              </div>

              {/* What needs to be fixed */}
              {issue.proposedChanges && (
                <div>
                  <p className="text-xs text-muted-foreground">What needs to be fixed</p>
                  <p className="text-sm">{issue.proposedChanges}</p>
                </div>
              )}

              {/* Evidence Photos */}
              {issue.attachments && issue.attachments.length > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground mb-2">Evidence</p>
                  <div className="grid grid-cols-4 gap-2">
                    {issue.attachments.map((url, index) => (
                      <img 
                        key={index}
                        src={url} 
                        alt={`Evidence ${index + 1}`}
                        className="w-full aspect-square object-cover rounded-md"
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Response Input */}
          <div>
            <Label htmlFor="issue-response" className="text-sm font-medium mb-2 block">
              Your Response
            </Label>
            <Textarea
              id="issue-response"
              placeholder="Explain how you'll address the issue or why you disagree..."
              value={response}
              onChange={(e) => onResponseChange(e.target.value)}
              rows={4}
              className="resize-none"
            />
          </div>
          
          {/* Action Buttons */}
          <div className="flex gap-3">
            <Button
              variant="outline"
              className="flex-1"
              onClick={onDecline}
              disabled={!response.trim() || isSubmitting}
            >
              <X className="h-4 w-4 mr-2" />
              Decline
            </Button>
            <Button
              className="flex-1"
              onClick={onAccept}
              disabled={!response.trim() || isSubmitting}
            >
              <Check className="h-4 w-4 mr-2" />
              Accept & Fix
            </Button>
          </div>

          <p className="text-xs text-muted-foreground text-center">
            If you decline, the client can revise their request or escalate to marketplace review.
          </p>
        </div>
      </DrawerContent>
    </Drawer>
  );
};
