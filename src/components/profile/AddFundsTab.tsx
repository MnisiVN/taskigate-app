import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Wallet, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { z } from "zod";

const depositSchema = z.object({
  amount: z.number().min(50, "Minimum deposit amount is R50.00").max(1000000, "Maximum deposit amount is R1,000,000.00")
});

interface AddFundsTabProps {
  tokenId: string;
}

export const AddFundsTab = ({ tokenId }: AddFundsTabProps) => {
  const { toast } = useToast();
  const [amount, setAmount] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleAddFunds = async (e: React.FormEvent) => {
    e.preventDefault();

    const depositAmount = parseFloat(amount);
    if (isNaN(depositAmount)) {
      toast({
        variant: "destructive",
        title: "Invalid amount",
        description: "Please enter a valid amount",
      });
      return;
    }

    // Validate with zod schema
    const validation = depositSchema.safeParse({ amount: depositAmount });
    if (!validation.success) {
      toast({
        variant: "destructive",
        title: "Invalid amount",
        description: validation.error.errors[0].message,
      });
      return;
    }

    try {
      setIsLoading(true);

      toast({
        title: "Processing...",
        description: "Redirecting to payment checkout",
      });

      const { data, error } = await supabase.functions.invoke('generate-deposit-link', {
        body: { tokenId, amount: depositAmount }
      });

      if (error) throw error;
      if (data?.depositUrl) {
        // Navigate to checkout page in same tab (same as accept bid)
        window.location.href = data.depositUrl;
      } else {
        throw new Error('No deposit URL returned');
      }
    } catch (err) {
      console.error('Failed to generate deposit link:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to generate deposit link';
      toast({
        variant: "destructive",
        title: "Failed to generate link",
        description: errorMessage,
      });
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleAddFunds} className="space-y-6">
        {/* Info Card */}
        <div className="p-4 rounded-lg bg-accent/50 border border-border/50">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Wallet className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1">
              <h4 className="font-semibold mb-1">Secure Payment Processing</h4>
              <p className="text-sm text-muted-foreground">
                All payments are processed securely by TradeSafe. Funds are available immediately after confirmation.
              </p>
            </div>
          </div>
        </div>

        {/* Amount Input */}
        <div className="space-y-2">
          <Label htmlFor="amount" className="text-base font-semibold">
            Deposit Amount (ZAR) <span className="text-destructive">*</span>
          </Label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-semibold text-muted-foreground">R</span>
            <Input
              id="amount"
              type="number"
              step="0.01"
              min="50"
              placeholder="Enter amount to deposit"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="pl-12 h-12 text-lg"
              required
            />
          </div>
          <p className="text-sm text-muted-foreground flex items-center gap-2">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary"></span>
            Minimum deposit amount is R50.00
          </p>
        </div>

        {/* Payment Methods Info */}
        <div className="bg-muted/50 p-4 rounded-lg border">
          <p className="text-sm font-medium mb-2">Available Payment Methods</p>
          <p className="text-sm text-muted-foreground">
            Payment methods are configured in your TradeSafe dashboard and will be available at checkout.
          </p>
        </div>

        {/* Submit Button */}
        <div className="pt-2">
          <Button
            type="submit"
            className="w-full h-12 text-base font-semibold gap-2"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <Wallet className="h-5 w-5" />
                Continue to Payment
              </>
            )}
          </Button>
          <p className="text-xs text-center text-muted-foreground mt-3">
            You will be redirected to secure payment checkout
          </p>
        </div>
      </form>
    </div>
  );
};
