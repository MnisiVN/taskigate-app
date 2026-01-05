import { useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useWallet } from "@/hooks/useWallet";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, Zap, Building2, Info, Clock } from "lucide-react";
import { tradeSafeClient, TokenData } from "@/lib/tradeSafeClient";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";

interface WithdrawTabProps {
  tokenId: string;
  tokenData: TokenData;
  onWithdrawSuccess: () => void;
}

// Banks that support Real Time Clearance (RTC)
const RTC_SUPPORTED_BANKS = [
  "ABSA",
  "AFRICAN_BANK",
  "ALBARAKA",
  "BIDVEST",
  "CAPITEC",
  "MERCANTILE", // Capitec Business / Mercantile Bank
  "DISCOVERY",
  "FNB",
  "INVESTEC",
  "NEDBANK",
  "POSTBANK",
  "SASFIN",
];

// Standard Bank uses standard withdraw fee only (no RTC)
const STANDARD_BANK_ENUM = "STANDARD";

export const WithdrawTab = ({ tokenId, tokenData, onWithdrawSuccess }: WithdrawTabProps) => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [amount, setAmount] = useState('');
  const [useRTC, setUseRTC] = useState(false);
  const [loading, setLoading] = useState(false);
  const { heldBalance } = useWallet();

  const hasBankAccount = tokenData.bankAccount !== undefined && tokenData.bankAccount !== null;

  // Check if user's bank supports RTC
  const userBankCode = tokenData.bankAccount?.bank;
  const isRTCSupported = useMemo(() => {
    if (!userBankCode) return false;
    // Standard Bank doesn't support RTC
    if (userBankCode === STANDARD_BANK_ENUM) return false;
    return RTC_SUPPORTED_BANKS.includes(userBankCode);
  }, [userBankCode]);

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
      // Only use RTC if supported
      await tradeSafeClient.withdraw(tokenId, withdrawAmount, useRTC && isRTCSupported);
      
      // Sync local wallet balance with TradeSafe after withdrawal
      try {
        await supabase.functions.invoke('sync-wallet-balance');
      } catch (syncError) {
        console.error('Failed to sync wallet after withdrawal:', syncError);
      }
      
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
      <div className="space-y-4">
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <p className="font-medium mb-2">Bank Account Required</p>
            <p className="text-sm">
              You need to add a bank account before you can withdraw funds.
            </p>
          </AlertDescription>
        </Alert>
        <Button 
          onClick={() => navigate('/settings')}
          className="w-full gap-2"
        >
          <Building2 className="h-4 w-4" />
          Add Bank Account
        </Button>
      </div>
    );
  }

  const standardFee = 5.00;
  // RTC fee TBC - using standard fee until pricing confirmed
  const fee = standardFee;
  const total = parseFloat(amount) || 0;
  const netAmount = total - fee;

  return (
    <div className="space-y-5">
      {/* Balance Display */}
      <div className="p-4 bg-muted rounded-2xl">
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
            className="pl-8 rounded-xl"
            min="0"
            max={tokenData.balance}
            step="0.01"
          />
        </div>
      </div>

      {/* Instant EFT Toggle - Only show for supported banks */}
      {isRTCSupported && (
        <div className="space-y-2">
          <div className="flex items-center justify-between p-4 border rounded-2xl">
            <div className="flex items-center gap-3">
              <Zap className="h-5 w-5 text-primary" />
              <div>
                <p className="font-medium text-sm">Instant EFT (RTC)</p>
                <p className="text-xs text-muted-foreground">
                  Receive funds faster
                </p>
              </div>
            </div>
            <Switch
              checked={useRTC}
              onCheckedChange={setUseRTC}
            />
          </div>
          
          {/* RTC Info Notes - Summarized */}
          {useRTC && (
            <div className="p-3 bg-muted/50 rounded-2xl flex items-start gap-2">
              <Clock className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
              <p className="text-xs text-muted-foreground">
                RTC is subject to TradeSafe's bi-daily payment runs & cut-off times. A clearance fee will be deducted from your withdrawal amount.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Standard Bank notice */}
      {userBankCode === STANDARD_BANK_ENUM && (
        <div className="p-3 bg-muted rounded-2xl flex items-start gap-2">
          <Info className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
          <p className="text-xs text-muted-foreground">
            Instant EFT is not available for Standard Bank. Standard fees apply.
          </p>
        </div>
      )}

      {/* Fee Breakdown */}
      {total > 0 && (
        <div className="p-4 bg-muted/50 rounded-2xl space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Withdrawal amount</span>
            <span>R {total.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">
              {(useRTC && isRTCSupported) ? 'Instant EFT fee' : 'Standard fee'}
            </span>
            <span>R {fee.toFixed(2)}</span>
          </div>
          <div className="flex justify-between font-semibold pt-2 border-t">
            <span>You will receive</span>
            <span className="text-primary">R {Math.max(0, netAmount).toFixed(2)}</span>
          </div>
        </div>
      )}

      <Button 
        onClick={handleWithdraw}
        disabled={loading || !amount || parseFloat(amount) <= 0 || parseFloat(amount) > tokenData.balance}
        className="w-full rounded-xl"
      >
        {loading ? 'Processing...' : 'Withdraw Funds'}
      </Button>

      <p className="text-xs text-muted-foreground text-center">
        {(useRTC && isRTCSupported) 
          ? "Processed during bi-daily payment runs."
          : "Arrives within 1-2 business days."
        }
      </p>
    </div>
  );
};
