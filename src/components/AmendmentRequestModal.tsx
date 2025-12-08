import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { LoadingOverlay } from "@/components/ui/loading-overlay";
import { useIsMobile } from "@/hooks/use-mobile";
import { ArrowLeft } from "lucide-react";

interface AmendmentRequestModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: {
    reasonCategory: string;
    reasonDetails: string;
    proposedChanges?: string;
    proposedRefund?: number;
  }) => void;
  isSubmitting: boolean;
}

const REASON_CATEGORIES = [
  { value: "missing_deliverables", label: "Missing or Low-Quality Deliverables" },
  { value: "scope_mismatch", label: "Scope Mismatch / Billing Issue" },
  { value: "missed_deadline", label: "Missed Deadlines" },
  { value: "missing_coc", label: "Missing Certificate of Compliance/Warranty" },
  { value: "no_proof", label: "No Proof / Can't Access Files" },
  { value: "other", label: "Other Issue" },
];

export const AmendmentRequestModal = ({
  open,
  onOpenChange,
  onSubmit,
  isSubmitting,
}: AmendmentRequestModalProps) => {
  const isMobile = useIsMobile();
  const [reasonCategory, setReasonCategory] = useState("");
  const [reasonDetails, setReasonDetails] = useState("");
  const [proposedChanges, setProposedChanges] = useState("");
  const [proposedRefund, setProposedRefund] = useState("");

  const handleSubmit = () => {
    onSubmit({
      reasonCategory,
      reasonDetails,
      proposedChanges: proposedChanges || undefined,
      proposedRefund: proposedRefund ? parseFloat(proposedRefund) : undefined,
    });
    
    // Reset form
    setReasonCategory("");
    setReasonDetails("");
    setProposedChanges("");
    setProposedRefund("");
  };

  const content = (
    <>
      {isMobile && (
        <div className="flex items-center gap-4 mb-4 px-4 pt-2">
          <Button variant="ghost" size="icon" onClick={() => onOpenChange(false)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h2 className="text-lg font-semibold">Request Amendment</h2>
        </div>
      )}

      <div className="space-y-4 py-4 flex-1 overflow-y-auto px-4">
        <div className="space-y-2">
          <Label htmlFor="category">Reason Category</Label>
          <Select value={reasonCategory} onValueChange={setReasonCategory}>
            <SelectTrigger>
              <SelectValue placeholder="Select a reason" />
            </SelectTrigger>
            <SelectContent>
              {REASON_CATEGORIES.map((cat) => (
                <SelectItem key={cat.value} value={cat.value}>
                  {cat.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="details">Details</Label>
          <Textarea
            id="details"
            placeholder="Explain what needs to be fixed or changed..."
            value={reasonDetails}
            onChange={(e) => setReasonDetails(e.target.value)}
            rows={4}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="changes">Proposed Changes (Optional)</Label>
          <Textarea
            id="changes"
            placeholder="Describe the specific changes you'd like..."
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
            placeholder="0.00"
            value={proposedRefund}
            onChange={(e) => setProposedRefund(e.target.value)}
          />
        </div>
      </div>

      <div className="flex gap-3 p-4 border-t bg-background">
        <Button
          variant="outline"
          onClick={() => onOpenChange(false)}
          disabled={isSubmitting}
          className="flex-1"
        >
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          disabled={isSubmitting || !reasonCategory || !reasonDetails}
          className="flex-1"
        >
          {isSubmitting ? "Submitting..." : "Submit Amendment Request"}
        </Button>
      </div>
    </>
  );

  if (isMobile) {
    return (
      <>
        <LoadingOverlay isOpen={isSubmitting} message="Submitting amendment request..." />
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
      <LoadingOverlay isOpen={isSubmitting} message="Submitting amendment request..." />
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Request Amendment</DialogTitle>
            <DialogDescription>
              Request changes or improvements to the completed work before final acceptance.
            </DialogDescription>
          </DialogHeader>
          {content}
        </DialogContent>
      </Dialog>
    </>
  );
};
