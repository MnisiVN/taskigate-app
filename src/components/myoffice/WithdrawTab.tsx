import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, Zap } from "lucide-react";
import { tradeSafeClient, TokenData } from "@/lib/tradeSafeClient";
import { useToast } from "@/hooks/use-toast";

interface WithdrawTabProps {
  tokenId: string;
  tokenData: TokenData;
  onWithdrawSuccess: () => void;
}

export const WithdrawTab = ({ tokenId, tokenData, onWithdrawSuccess }: WithdrawTabProps) => {
  const { toast } = useToast();
  const [amount, setAmount] = useState('');
  const [useRTC, setUseRTC] = useState(false);
  const [loading, setLoading] = useState(false);

  const hasBankAccount = tokenData.bankAccount !== undefined && tokenData.bankAccount !== null;

  const handleWithdraw = async () => {
    const withdrawAmount = parseFloat(amount);

    // Validation
    if (isNaN(withdrawAmount) || withdrawAmount <= 0) {
      toast({
        variant: "destructive",
        title: "Invalid amount",
        description: "Please enter a valid amount greater than 0",
      });
      return;
    }

    if (withdrawAmount > tokenData.balance) {
      toast({
        variant: "destructive",
        title: "Insufficient funds",
        description: "You don't have enough balance for this withdrawal",
      });
      return;
    }

    try {
      setLoading(true);
      await tradeSafeClient.withdraw(tokenId, withdrawAmount, useRTC);
      
      toast({
        title: "Withdrawal successful",
        description: `R ${withdrawAmount.toFixed(2)} has been withdrawn from your wallet`,
      });

      setAmount('');
      onWithdrawSuccess();
    } catch (error) {
      console.error('Withdrawal failed:', error);
      toast({
        variant: "destructive",
        title: "Withdrawal failed",
        description: error instanceof Error ? error.message : "Please try again",
      });
    } finally {
      setLoading(false);
    }
  };

  if (!hasBankAccount) {
    return (
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          <p className="font-medium mb-2">Bank Account Required</p>
          <p className="text-sm">
            You need to add a bank account before you can withdraw funds. 
            Bank details can be added once in the Settings tab.
          </p>
        </AlertDescription>
      </Alert>
    );
  }

  const standardFee = 5.00;
  const rtcFee = 15.00;
  const fee = useRTC ? rtcFee : standardFee;
  const total = parseFloat(amount) || 0;
  const netAmount = total - fee;

  return (
    <div className="space-y-6">
      {/* Available Balance */}
      <div className="p-4 bg-muted rounded-lg">
        <p className="text-sm text-muted-foreground mb-1">Available Balance</p>
        <p className="text-2xl font-bold">
          R {tokenData.balance.toFixed(2)}
        </p>
      </div>

      {/* Amount Input */}
      <div className="space-y-2">
        <Label htmlFor="amount">Withdrawal Amount</Label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
            R
          </span>
          <Input
            id="amount"
            type="number"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="pl-8"
            min="0"
            max={tokenData.balance}
            step="0.01"
          />
        </div>
      </div>

      {/* Instant EFT Toggle */}
      <div className="flex items-center justify-between p-4 border rounded-lg">
        <div className="flex items-center gap-3">
          <Zap className="h-5 w-5 text-amber-500" />
          <div>
            <p className="font-medium">Instant EFT (RTC)</p>
            <p className="text-xs text-muted-foreground">
              Receive funds within minutes
            </p>
          </div>
        </div>
        <Switch checked={useRTC} onCheckedChange={setUseRTC} />
      </div>

      {/* Fee Breakdown */}
      {total > 0 && (
        <div className="p-4 bg-muted/50 rounded-lg space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Amount</span>
            <span className="font-medium">R {total.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">
              {useRTC ? 'Instant' : 'Standard'} EFT Fee
            </span>
            <span className="font-medium">- R {fee.toFixed(2)}</span>
          </div>
          <div className="h-px bg-border my-2" />
          <div className="flex justify-between text-base">
            <span className="font-semibold">You will receive</span>
            <span className="font-bold">R {netAmount.toFixed(2)}</span>
          </div>
        </div>
      )}

      {/* Processing Time */}
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription className="text-xs">
          {useRTC 
            ? 'Instant EFT typically processes within 5-30 minutes'
            : 'Standard EFT typically processes within 1-2 business days'
          }
        </AlertDescription>
      </Alert>

      {/* Submit Button */}
      <Button
        onClick={handleWithdraw}
        disabled={loading || !amount || parseFloat(amount) <= 0}
        className="w-full"
      >
        {loading ? 'Processing...' : 'Withdraw Funds'}
      </Button>
    </div>
  );
};
