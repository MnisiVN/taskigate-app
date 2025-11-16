import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Check, X } from "lucide-react";

interface AmendmentResponseSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  response: string;
  onResponseChange: (response: string) => void;
  onAccept: () => void;
  onDecline: () => void;
  isSubmitting: boolean;
}

export const AmendmentResponseSheet = ({
  open,
  onOpenChange,
  response,
  onResponseChange,
  onAccept,
  onDecline,
  isSubmitting,
}: AmendmentResponseSheetProps) => {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Respond to Amendment</DrawerTitle>
        </DrawerHeader>
        
        <div className="px-4 pb-6 space-y-4">
          <div>
            <Label htmlFor="amendment-response" className="text-sm font-medium text-gray-900 mb-2 block">
              Your Response
            </Label>
            <Textarea
              id="amendment-response"
              placeholder="Explain how you'll address the issue or why you disagree..."
              value={response}
              onChange={(e) => onResponseChange(e.target.value)}
              rows={6}
              className="resize-none"
            />
          </div>
          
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
        </div>
      </DrawerContent>
    </Drawer>
  );
};
