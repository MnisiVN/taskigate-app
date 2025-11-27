import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";

import { Shield, AlertCircle, Check, CreditCard, Building2 } from "lucide-react";
import { tradeSafeClient, TokenData, TokenSettings, BankAccount } from "@/lib/tradeSafeClient";
import { useToast } from "@/hooks/use-toast";

interface SettingsTabProps {
  tokenId: string;
  tokenData: TokenData;
  onUpdate: () => void;
  activeSection?: 'payment-policy' | 'bank-account';
}

export const SettingsTab = ({ tokenId, tokenData, onUpdate, activeSection: propActiveSection }: SettingsTabProps) => {
  const { toast } = useToast();
  const [loadingSettings, setLoadingSettings] = useState(false);
  const [loadingBank, setLoadingBank] = useState(false);
  const [internalActiveSection, setInternalActiveSection] = useState<'payment-policy' | 'bank-account'>('payment-policy');
  
  const activeSection = propActiveSection || internalActiveSection;

  // Payout settings
  const [payoutInterval, setPayoutInterval] = useState<string>(
    tokenData.settings?.payout.interval || 'IMMEDIATE'
  );
  const [refundPolicy, setRefundPolicy] = useState<string>(
    tokenData.settings?.payout.refund || 'WALLET'
  );

  // Bank details
  const [accountNumber, setAccountNumber] = useState('');
  const [accountType, setAccountType] = useState<'CHEQUE' | 'SAVINGS' | 'CREDIT'>('CHEQUE');
  const [bank, setBank] = useState('');
  const [branchCode, setBranchCode] = useState('');

  const hasBankAccount = tokenData.bankAccount !== undefined && tokenData.bankAccount !== null;

  // South African banks with their universal/online branch codes
  const rsaBanks = [
    { name: "ABSA Bank", code: "632005" },
    { name: "African Bank", code: "430000" },
    { name: "Bidvest Bank", code: "462005" },
    { name: "Capitec Bank", code: "470010" },
    { name: "Discovery Bank", code: "679000" },
    { name: "FNB (First National Bank)", code: "250655" },
    { name: "Investec Bank", code: "580105" },
    { name: "Nedbank", code: "198765" },
    { name: "Standard Bank", code: "051001" },
    { name: "TymeBank", code: "678910" },
    { name: "Grindrod Bank", code: "584000" },
    { name: "Sasfin Bank", code: "683000" },
    { name: "Mercantile Bank", code: "450105" },
    { name: "Bank Zero", code: "888000" },
  ];

  const handleBankChange = (selectedBank: string) => {
    setBank(selectedBank);
    // Auto-populate branch code based on selected bank
    const bankData = rsaBanks.find(b => b.name === selectedBank);
    if (bankData) {
      setBranchCode(bankData.code);
    }
  };

  const handleUpdateSettings = async () => {
    try {
      setLoadingSettings(true);
      
      const settings: TokenSettings = {
        payout: {
          interval: payoutInterval as any,
          refund: refundPolicy as any
        }
      };

      await tradeSafeClient.updateSettings(tokenId, settings);
      
      toast({
        title: "Settings updated",
        description: "Your payout and refund policies have been updated",
      });

      onUpdate();
    } catch (error) {
      console.error('Failed to update settings:', error);
      toast({
        variant: "destructive",
        title: "Update failed",
        description: error instanceof Error ? error.message : "Please try again",
      });
    } finally {
      setLoadingSettings(false);
    }
  };

  const handleAddBank = async () => {
    if (!accountNumber || !bank || !branchCode) {
      toast({
        variant: "destructive",
        title: "Missing information",
        description: "Please fill in all bank account details",
      });
      return;
    }

    try {
      setLoadingBank(true);
      
      const bankAccount: BankAccount = {
        accountNumber,
        accountType,
        bank,
        branchCode
      };

      await tradeSafeClient.addBankAccount(tokenId, bankAccount);
      
      toast({
        title: "Bank account added",
        description: "Your bank details have been saved securely",
      });

      // Clear form
      setAccountNumber('');
      setBank('');
      setBranchCode('');
      
      onUpdate();
    } catch (error) {
      console.error('Failed to add bank account:', error);
      toast({
        variant: "destructive",
        title: "Failed to add bank account",
        description: error instanceof Error ? error.message : "Please try again",
      });
    } finally {
      setLoadingBank(false);
    }
  };

  return (
    <div className="w-full space-y-4">
      {/* Horizontal tabs - only show if not controlled by parent */}
      {!propActiveSection && (
        <div className="flex gap-2 border-b">
          <button
            onClick={() => setInternalActiveSection('payment-policy')}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              activeSection === 'payment-policy'
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground hover:border-muted-foreground/50'
            }`}
          >
            <CreditCard className="h-4 w-4" />
            <span>Payment Policy</span>
          </button>
          <button
            onClick={() => setInternalActiveSection('bank-account')}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              activeSection === 'bank-account'
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground hover:border-muted-foreground/50'
            }`}
          >
            <Building2 className="h-4 w-4" />
            <span>Bank Account</span>
          </button>
        </div>
      )}

      {/* Content area */}
      <div className="w-full">
        {activeSection === 'payment-policy' && (
          <Card className="p-4 md:p-6">
            <div className="space-y-4">
              <div>
                <h3 className="text-base md:text-lg font-semibold mb-2">Payment Policies</h3>
                <p className="text-xs md:text-sm text-muted-foreground">
                  Configure how and when you receive payments and refunds
                </p>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="payout-interval">Payout Interval (Seller)</Label>
                  <Select value={payoutInterval} onValueChange={setPayoutInterval}>
                    <SelectTrigger id="payout-interval">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="IMMEDIATE">Immediate</SelectItem>
                      <SelectItem value="DAILY">Daily</SelectItem>
                      <SelectItem value="WEEKLY">Weekly</SelectItem>
                      <SelectItem value="BIMONTHLY">Bi-Monthly</SelectItem>
                      <SelectItem value="MONTHLY">Monthly</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    How frequently completed earnings are paid out
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="refund-policy">Refund Policy (Buyer)</Label>
                  <Select value={refundPolicy} onValueChange={setRefundPolicy}>
                    <SelectTrigger id="refund-policy">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="IMMEDIATE">Immediate to Original Payment Method</SelectItem>
                      <SelectItem value="WALLET">To Wallet</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    Where refunds are sent when a transaction is cancelled
                  </p>
                </div>
              </div>

              <Button 
                onClick={handleUpdateSettings}
                disabled={loadingSettings}
                className="w-full"
              >
                {loadingSettings ? 'Updating...' : 'Save Payment Policies'}
              </Button>
            </div>
          </Card>
        )}

        {activeSection === 'bank-account' && (
          <Card className="p-4 md:p-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 md:h-5 md:w-5 text-primary" />
                <h3 className="text-base md:text-lg font-semibold">Bank Account Details</h3>
              </div>

              {hasBankAccount ? (
                <Alert>
                  <Check className="h-4 w-4" />
                  <AlertDescription>
                    <p className="font-medium mb-1">Bank Account Connected</p>
                    <p className="text-sm">
                      Your bank account has been saved. For security reasons, bank details 
                      cannot be changed once added. If you need to use a different account, 
                      please contact support.
                    </p>
                  </AlertDescription>
                </Alert>
              ) : (
                <>
                  <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription className="text-sm">
                      Bank account can only be added once and cannot be changed. 
                      Make sure all details are correct before submitting.
                    </AlertDescription>
                  </Alert>

                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="account-number">Account Number</Label>
                      <Input
                        id="account-number"
                        type="text"
                        placeholder="Enter account number"
                        value={accountNumber}
                        onChange={(e) => setAccountNumber(e.target.value)}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="account-type">Account Type</Label>
                      <Select value={accountType} onValueChange={(v: any) => setAccountType(v)}>
                        <SelectTrigger id="account-type">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="CHEQUE">Cheque/Current</SelectItem>
                          <SelectItem value="SAVINGS">Savings</SelectItem>
                          <SelectItem value="CREDIT">Credit</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="bank-name">Bank Name</Label>
                      <Select value={bank} onValueChange={handleBankChange}>
                        <SelectTrigger id="bank-name">
                          <SelectValue placeholder="Select your bank" />
                        </SelectTrigger>
                        <SelectContent>
                          {rsaBanks.map((bankItem) => (
                            <SelectItem key={bankItem.name} value={bankItem.name}>
                              {bankItem.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-muted-foreground">
                        Select your bank from the list
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="branch-code">Branch Code</Label>
                      <Input
                        id="branch-code"
                        type="text"
                        placeholder="Auto-filled based on bank"
                        value={branchCode}
                        onChange={(e) => setBranchCode(e.target.value)}
                      />
                      <p className="text-xs text-muted-foreground">
                        Universal branch code (auto-filled, editable if needed)
                      </p>
                    </div>

                    <Button 
                      onClick={handleAddBank}
                      disabled={loadingBank || !accountNumber || !bank || !branchCode}
                      className="w-full"
                    >
                      {loadingBank ? 'Adding...' : 'Add Bank Account'}
                    </Button>
                  </div>
                </>
              )}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};
