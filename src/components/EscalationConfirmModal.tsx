import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription, DrawerFooter } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle, Clock, Shield } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";

interface EscalationConfirmModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (reason: string) => void;
  isSubmitting: boolean;
}

export const EscalationConfirmModal = ({
  open,
  onOpenChange,
  onConfirm,
  isSubmitting,
}: EscalationConfirmModalProps) => {
  const isMobile = useIsMobile();
  const [reason, setReason] = useState("");

  const handleConfirm = () => {
    onConfirm(reason);
    setReason("");
  };

  const content = (
    <div className="space-y-4">
      <Alert variant="destructive" className="bg-destructive/10 border-destructive/30 rounded-xl">
        <AlertTriangle className="h-4 w-4" />
        <AlertDescription>
          This will submit the issue to our support team for review. Use this when you and the tasker cannot reach an agreement.
        </AlertDescription>
      </Alert>

      <div className="space-y-3">
        <div className="flex items-start gap-3 p-3 bg-muted rounded-xl">
          <Clock className="h-5 w-5 text-muted-foreground mt-0.5" />
          <div>
            <p className="text-sm font-medium">48-hour resolution</p>
            <p className="text-xs text-muted-foreground">Our support team will review and make a binding decision</p>
          </div>
        </div>

        <div className="flex items-start gap-3 p-3 bg-muted rounded-xl">
          <Shield className="h-5 w-5 text-muted-foreground mt-0.5" />
          <div>
            <p className="text-sm font-medium">Fair & final decision</p>
            <p className="text-xs text-muted-foreground">We'll review all evidence and apply a resolution</p>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="escalation-reason">Why are you escalating? (Optional)</Label>
        <Textarea
          id="escalation-reason"
          placeholder="Explain why you couldn't reach an agreement with the tasker..."
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={3}
        />
      </div>
    </div>
  );

  const footer = (
    <div className="flex gap-3 w-full">
      <Button
        variant="outline"
        className="flex-1"
        onClick={() => onOpenChange(false)}
        disabled={isSubmitting}
      >
        Cancel
      </Button>
      <Button
        variant="destructive"
        className="flex-1"
        onClick={handleConfirm}
        disabled={isSubmitting}
      >
        {isSubmitting ? "Escalating..." : "Escalate to Support"}
      </Button>
    </div>
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Escalate to Support</DrawerTitle>
            <DrawerDescription>
              Request a binding decision from our support team
            </DrawerDescription>
          </DrawerHeader>
          <div className="px-4 pb-4">
            {content}
          </div>
          <DrawerFooter className="pt-2">
            {footer}
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[450px]">
        <DialogHeader>
          <DialogTitle>Escalate to Support</DialogTitle>
          <DialogDescription>
            Request a binding decision from our support team
          </DialogDescription>
        </DialogHeader>
        {content}
        <DialogFooter className="gap-2 sm:gap-0">
          {footer}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
