import { useState, useEffect } from "react";
import { useFormMode } from "@/contexts/FormModeContext";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Check, X, DollarSign, RefreshCw, Clock, AlertCircle, MessageSquare } from "lucide-react";
import { cn } from "@/lib/utils";

interface CounterOffer {
  type: 'discount' | 'rework' | 'extend_inspection';
  proposedRefund?: number;
  proposedDaysToDeliver?: number;
  proposedDaysToInspect?: number;
  message: string;
}

interface IssueResponseSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  response: string;
  onResponseChange: (response: string) => void;
  onAccept: () => void;
  onDecline: (counterOffer?: CounterOffer) => void;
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
  maxAmount?: number;
}

const ISSUE_TYPE_LABELS: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  discount: { label: "Discount Request", icon: DollarSign, color: "text-amber-600" },
  rework: { label: "Rework Request", icon: RefreshCw, color: "text-blue-600" },
  extend_inspection: { label: "Inspection Extension", icon: Clock, color: "text-purple-600" },
};

const REASON_LABELS: Record<string, string> = {
  // Work issue categories
  quality_issues: "Quality Issues",
  incomplete_work: "Incomplete Work",
  scope_mismatch: "Scope Mismatch",
  missed_deadline: "Missed Deadline",
  missing_documentation: "Missing Documentation",
  other: "Other",
  // Inspection extension categories
  complex_deliverables: "Complex Deliverables",
  third_party_verification: "Awaiting Third-Party Verification",
  personal_circumstances: "Personal Circumstances",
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
  maxAmount = 0,
}: IssueResponseSheetProps) => {
  const { registerForm } = useFormMode();
  const [showCounterOffer, setShowCounterOffer] = useState(false);

  // Register form when sheet is open to prevent disruptive refetches
  useEffect(() => {
    if (open) {
      const unregister = registerForm();
      return unregister;
    }
  }, [open, registerForm]);
  const [counterOfferType, setCounterOfferType] = useState<'discount' | 'rework' | 'extend_inspection'>('discount');
  const [counterRefund, setCounterRefund] = useState("0");
  const [counterDaysToDeliver, setCounterDaysToDeliver] = useState("3");
  const [counterDaysToInspect, setCounterDaysToInspect] = useState("2");

  const issueTypeInfo = issue?.issueType ? ISSUE_TYPE_LABELS[issue.issueType] : null;
  const IssueIcon = issueTypeInfo?.icon || AlertCircle;

  const handleDecline = () => {
    if (showCounterOffer) {
      const counterOffer: CounterOffer = {
        type: counterOfferType,
        message: response,
      };

      if (counterOfferType === 'discount') {
        counterOffer.proposedRefund = parseFloat(counterRefund) || 0;
      } else if (counterOfferType === 'rework') {
        counterOffer.proposedDaysToDeliver = parseInt(counterDaysToDeliver) || 3;
        counterOffer.proposedDaysToInspect = parseInt(counterDaysToInspect) || 2;
      } else if (counterOfferType === 'extend_inspection') {
        counterOffer.proposedDaysToInspect = parseInt(counterDaysToInspect) || 2;
      }

      onDecline(counterOffer);
    } else {
      onDecline();
    }
  };

  const resetCounterOffer = () => {
    setCounterRefund("0");
    setCounterDaysToDeliver("3");
    setCounterDaysToInspect("2");
    setCounterOfferType('discount');
  };

  const handleToggleCounterOffer = (checked: boolean) => {
    setShowCounterOffer(checked);
    if (!checked) {
      resetCounterOffer();
    }
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[90vh]">
        <DrawerHeader className="pb-2">
          <DrawerTitle>Respond to Client's Issue</DrawerTitle>
        </DrawerHeader>
        
        <div className="px-4 pb-6 space-y-4 overflow-y-auto">
          {/* Issue Summary */}
          {issue && (
            <div className="bg-muted/50 rounded-xl p-4 space-y-3">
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
                <p className="text-xs text-muted-foreground mb-2">Client's Proposed Resolution</p>
                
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
                        className="w-full aspect-square object-cover rounded-xl"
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
              rows={3}
              className="resize-none"
            />
          </div>

          {/* Counter-Offer Toggle */}
          <div className="flex items-center justify-between py-2 px-3 bg-muted/50 rounded-xl">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-muted-foreground" />
              <Label htmlFor="counter-offer-toggle" className="text-sm cursor-pointer">
                Make a counter-offer
              </Label>
            </div>
            <Switch
              id="counter-offer-toggle"
              checked={showCounterOffer}
              onCheckedChange={handleToggleCounterOffer}
            />
          </div>

          {/* Counter-Offer Form */}
          {showCounterOffer && (
            <div className="space-y-4 p-4 border border-border rounded-xl bg-background">
              <p className="text-sm font-medium">Your Counter-Offer</p>
              
              {/* Counter-offer type selection */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setCounterOfferType('discount')}
                  className={cn(
                    "flex flex-col items-center gap-1 p-2 rounded-xl border text-center transition-all",
                    counterOfferType === 'discount' 
                      ? "border-primary bg-primary/5 ring-1 ring-primary" 
                      : "border-border hover:border-muted-foreground/30"
                  )}
                >
                  <DollarSign className={cn("h-4 w-4", counterOfferType === 'discount' && "text-primary")} />
                  <span className="text-xs">Discount</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCounterOfferType('rework')}
                  className={cn(
                    "flex flex-col items-center gap-1 p-2 rounded-xl border text-center transition-all",
                    counterOfferType === 'rework' 
                      ? "border-primary bg-primary/5 ring-1 ring-primary" 
                      : "border-border hover:border-muted-foreground/30"
                  )}
                >
                  <RefreshCw className={cn("h-4 w-4", counterOfferType === 'rework' && "text-primary")} />
                  <span className="text-xs">Rework</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCounterOfferType('extend_inspection')}
                  className={cn(
                    "flex flex-col items-center gap-1 p-2 rounded-xl border text-center transition-all",
                    counterOfferType === 'extend_inspection' 
                      ? "border-primary bg-primary/5 ring-1 ring-primary" 
                      : "border-border hover:border-muted-foreground/30"
                  )}
                >
                  <Clock className={cn("h-4 w-4", counterOfferType === 'extend_inspection' && "text-primary")} />
                  <span className="text-xs">Extend</span>
                </button>
              </div>

              {/* Counter-offer fields based on type */}
              {counterOfferType === 'discount' && (
                <div className="space-y-2">
                  <Label htmlFor="counter-refund">Counter discount amount (R)</Label>
                  <Input
                    id="counter-refund"
                    type="number"
                    step="0.01"
                    min="0"
                    max={maxAmount}
                    placeholder="0.00"
                    value={counterRefund}
                    onChange={(e) => {
                      const value = parseFloat(e.target.value) || 0;
                      if (value <= maxAmount) {
                        setCounterRefund(e.target.value);
                      } else {
                        setCounterRefund(maxAmount.toFixed(2));
                      }
                    }}
                  />
                  <p className="text-xs text-muted-foreground">
                    Offer a smaller discount than what the client requested
                  </p>
                </div>
              )}

              {counterOfferType === 'rework' && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="counter-days-deliver">Days to fix</Label>
                    <Input
                      id="counter-days-deliver"
                      type="number"
                      min="1"
                      max="14"
                      value={counterDaysToDeliver}
                      onChange={(e) => setCounterDaysToDeliver(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="counter-days-inspect">Days to review</Label>
                    <Input
                      id="counter-days-inspect"
                      type="number"
                      min="1"
                      max="7"
                      value={counterDaysToInspect}
                      onChange={(e) => setCounterDaysToInspect(e.target.value)}
                    />
                  </div>
                </div>
              )}

              {counterOfferType === 'extend_inspection' && (
                <div className="space-y-2">
                  <Label htmlFor="counter-days-inspect-ext">Days to extend inspection</Label>
                  <Input
                    id="counter-days-inspect-ext"
                    type="number"
                    min="1"
                    max="7"
                    value={counterDaysToInspect}
                    onChange={(e) => setCounterDaysToInspect(e.target.value)}
                  />
                </div>
              )}
            </div>
          )}
          
          {/* Action Buttons */}
          <div className="flex gap-3">
            <Button
              variant="outline"
              className="flex-1 border-destructive/50 text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={handleDecline}
              disabled={!response.trim() || isSubmitting}
            >
              <X className="h-4 w-4 mr-2" />
              {showCounterOffer ? "Counter-Offer" : "Decline"}
            </Button>
            <Button
              className="flex-1 bg-success text-success-foreground hover:bg-success/90"
              onClick={onAccept}
              disabled={!response.trim() || isSubmitting}
            >
              <Check className="h-4 w-4 mr-2" />
              Accept & Fix
            </Button>
          </div>

          <p className="text-xs text-muted-foreground text-center">
            {showCounterOffer 
              ? "Your counter-offer will be sent to the client for their consideration."
              : "If you decline, the client can revise their request or escalate to marketplace review."}
          </p>
        </div>
      </DrawerContent>
    </Drawer>
  );
};
