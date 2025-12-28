import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, FileEdit } from "lucide-react";
import { LoadingOverlay } from "@/components/ui/loading-overlay";
import { useIsMobile } from "@/hooks/use-mobile";

interface DeclineCompletionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAmendment: (data: {
    reasonCategory: string;
    reasonDetails: string;
    proposedChanges?: string;
    proposedRefund?: number;
  }) => void;
  onDispute: (data: { reason: string }) => void;
  isSubmitting: boolean;
  maxRefundAmount?: number;
}

// Reason categories with their primary actions
const REASON_CATEGORIES = [
  { 
    value: "missing_deliverables", 
    label: "Missing or Low-Quality Deliverables",
    primaryAction: "amendment",
    description: "Request rework or additional work"
  },
  { 
    value: "scope_mismatch", 
    label: "Scope Mismatch / Billing Issue",
    primaryAction: "amendment",
    description: "Discuss scope changes or pricing"
  },
  { 
    value: "missed_deadline", 
    label: "Missed Deadlines",
    primaryAction: "amendment",
    description: "Request new timeline or discount"
  },
  { 
    value: "missing_coc", 
    label: "Missing Certificate of Compliance/Warranty",
    primaryAction: "amendment",
    description: "Request required documentation"
  },
  { 
    value: "no_proof", 
    label: "No Proof / Can't Access Files",
    primaryAction: "amendment",
    description: "Request evidence or access"
  },
  { 
    value: "fraud_suspicious", 
    label: "Suspicious Activity / Potential Fraud",
    primaryAction: "dispute",
    description: "Serious concerns requiring admin review"
  },
  { 
    value: "other", 
    label: "Other Issue",
    primaryAction: "amendment",
    description: "Any other concern"
  },
];

export const DeclineCompletionModal = ({
  open,
  onOpenChange,
  onAmendment,
  onDispute,
  isSubmitting,
  maxRefundAmount = 0,
}: DeclineCompletionModalProps) => {
  const isMobile = useIsMobile();
  const [reasonCategory, setReasonCategory] = useState(REASON_CATEGORIES[0].value);
  const [reasonDetails, setReasonDetails] = useState("");
  const [proposedChanges, setProposedChanges] = useState("");
  const [proposedRefund, setProposedRefund] = useState("0");
  const [escalateToDispute, setEscalateToDispute] = useState(false);

  const selectedReason = REASON_CATEGORIES.find(r => r.value === reasonCategory);
  const willDispute = escalateToDispute || selectedReason?.primaryAction === "dispute";

  const handleSubmit = () => {
    if (willDispute) {
      // Submit as dispute
      onDispute({
        reason: `${selectedReason?.label}: ${reasonDetails}`,
      });
    } else {
      // Submit as amendment request
      onAmendment({
        reasonCategory,
        reasonDetails,
        proposedChanges: proposedChanges || undefined,
        proposedRefund: proposedRefund ? parseFloat(proposedRefund) : undefined,
      });
    }
    
    // Reset form
    setReasonCategory(REASON_CATEGORIES[0].value);
    setReasonDetails("");
    setProposedChanges("");
    setProposedRefund("0");
    setEscalateToDispute(false);
  };

  const content = (
    <>
      {isMobile && (
        <div className="mb-4 px-4 pt-4">
          <h2 className="text-lg font-semibold">Decline Completion</h2>
        </div>
      )}

      <div className="space-y-4 py-4 flex-1 overflow-y-auto px-4">
        <div className="space-y-2">
          <Label htmlFor="category">Reason for Declining</Label>
          <Select value={reasonCategory} onValueChange={setReasonCategory}>
            <SelectTrigger>
              <SelectValue placeholder="Select a reason" />
            </SelectTrigger>
            <SelectContent className="z-[9999] bg-popover border border-border">
              {REASON_CATEGORIES.map((cat) => (
                <SelectItem key={cat.value} value={cat.value}>
                  <div className="flex flex-col">
                    <span>{cat.label}</span>
                    <span className="text-xs text-muted-foreground">{cat.description}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {selectedReason && (
            <Alert className={willDispute ? "border-destructive" : ""}>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                {selectedReason.primaryAction === "dispute" 
                  ? "This issue will be escalated to admin dispute resolution."
                  : "This will request an amendment from the tasker. They'll have 48 hours to respond."
                }
              </AlertDescription>
            </Alert>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="details">Detailed Explanation *</Label>
          <Textarea
            id="details"
            placeholder="Explain the issue clearly..."
            value={reasonDetails}
            onChange={(e) => setReasonDetails(e.target.value)}
            rows={4}
          />
        </div>

        {selectedReason?.primaryAction === "amendment" && !escalateToDispute && (
          <>
            <div className="space-y-2">
              <Label htmlFor="changes">What Changes Are Needed?</Label>
              <Textarea
                id="changes"
                placeholder="Describe specific changes or fixes required..."
                value={proposedChanges}
                onChange={(e) => setProposedChanges(e.target.value)}
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="refund">Proposed Partial Refund (Optional)</Label>
              <Input
                id="refund"
                type="number"
                step="0.01"
                min="0"
                max={maxRefundAmount}
                placeholder="0.00"
                value={proposedRefund}
                onChange={(e) => {
                  let value = e.target.value;
                  // Limit to 2 decimal places
                  if (value.includes('.')) {
                    const [whole, decimal] = value.split('.');
                    if (decimal && decimal.length > 2) {
                      value = `${whole}.${decimal.slice(0, 2)}`;
                    }
                  }
                  const numValue = parseFloat(value) || 0;
                  if (numValue <= maxRefundAmount) {
                    setProposedRefund(value);
                  } else {
                    setProposedRefund(maxRefundAmount.toFixed(2));
                  }
                }}
              />
              <p className="text-xs text-muted-foreground">
                {maxRefundAmount > 0 
                  ? `Maximum refund: R${maxRefundAmount.toFixed(2)} (after platform fees)`
                  : "Leave blank if no refund is needed"}
              </p>
            </div>

            <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
              <input
                type="checkbox"
                id="escalate"
                checked={escalateToDispute}
                onChange={(e) => setEscalateToDispute(e.target.checked)}
                className="h-4 w-4"
              />
              <Label htmlFor="escalate" className="cursor-pointer text-sm">
                Escalate directly to dispute (skip amendment)
              </Label>
            </div>
          </>
        )}
      </div>

      <div className="flex gap-3 p-4 border-t bg-background">
        <Button
          onClick={handleSubmit}
          disabled={isSubmitting || !reasonCategory || !reasonDetails}
          variant={willDispute ? "destructive" : "default"}
          className="w-full"
        >
          {isSubmitting ? (
            "Submitting..."
          ) : willDispute ? (
            <>
              <AlertCircle className="mr-2 h-4 w-4" />
              Open Dispute
            </>
          ) : (
            <>
              <FileEdit className="mr-2 h-4 w-4" />
              Request Amendment
            </>
          )}
        </Button>
      </div>
    </>
  );

  if (isMobile) {
    return (
      <>
        <LoadingOverlay isOpen={isSubmitting} message="Submitting..." />
        <Drawer open={open} onOpenChange={onOpenChange}>
          <DrawerContent className="h-[95vh] h-[95dvh] flex flex-col">
            {content}
          </DrawerContent>
        </Drawer>
      </>
    );
  }

  return (
    <>
      <LoadingOverlay isOpen={isSubmitting} message="Submitting..." />
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[550px] max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Decline Completion</DialogTitle>
            <DialogDescription>
              Select the reason for declining and specify what needs to be addressed.
            </DialogDescription>
          </DialogHeader>
          {content}
        </DialogContent>
      </Dialog>
    </>
  );
};
