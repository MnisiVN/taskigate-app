import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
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

  const quickAmounts = [100, 500, 1000, 5000];

  const handleQuickAmount = (value: number) => {
    setAmount(value.toString());
  };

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
    <Card className="p-6">
      <form onSubmit={handleAddFunds} className="space-y-6">
        {/* Info Card */}
        <div className="p-4 rounded-lg bg-primary/5 border border-primary/10">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-primary/10 rounded-lg shrink-0">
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
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-semibold text-muted-foreground">
            R
          </span>
          <Input
            id="amount"
            type="number"
            step="0.01"
            min="50"
            max="1000000"
            placeholder="Enter amount to deposit"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="pl-12 h-14 text-lg"
            required
          />
        </div>
        <p className="text-sm text-muted-foreground">
          Minimum: R50.00 • Maximum: R1,000,000.00
        </p>
      </div>

      {/* Quick Amount Buttons */}
      <div className="grid grid-cols-4 gap-3">
        {quickAmounts.map((value) => (
          <Button
            key={value}
            type="button"
            variant="outline"
            onClick={() => handleQuickAmount(value)}
            className="h-12 font-semibold"
          >
            R{value}
          </Button>
        ))}
      </div>

        {/* Submit Button */}
        <Button
          type="submit"
          className="w-full h-14 text-base font-semibold gap-2"
          disabled={isLoading || !amount}
        >
          {isLoading ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              Processing...
            </>
          ) : (
            <>
              <Wallet className="h-5 w-5" />
              Continue to Checkout
            </>
          )}
        </Button>
      </form>
    </Card>
  );
};
