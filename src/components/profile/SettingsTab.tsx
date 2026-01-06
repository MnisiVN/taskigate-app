import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";

import { Shield, AlertCircle, Check, Building2 } from "lucide-react";
import { tradeSafeClient, TokenData, BankAccount } from "@/lib/tradeSafeClient";
import { useToast } from "@/hooks/use-toast";

// Helper to mask account number (show last 4 digits)
const maskAccountNumber = (accountNumber: string) => {
  if (!accountNumber || accountNumber.length <= 4) return accountNumber;
  return "••••" + accountNumber.slice(-4);
};

// Map bank enum values to display names
const bankDisplayNames: Record<string, string> = {
  ABSA: "ABSA Bank",
  AFRICAN_BANK: "African Bank",
  BIDVEST: "Bidvest Bank",
  CAPITEC: "Capitec Bank",
  DISCOVERY: "Discovery Bank",
  FNB: "FNB",
  INVESTEC: "Investec Bank",
  NEDBANK: "Nedbank",
  STANDARD: "Standard Bank",
  TYMEBANK: "TymeBank",
  GRINDROD: "Grindrod Bank",
  SASFIN: "Sasfin Bank",
  MERCANTILE: "Mercantile Bank",
  BANK_ZERO: "Bank Zero",
};

const getAccountTypeLabel = (type?: string) => {
  switch (type) {
    case "CHEQUE": return "Cheque/Current";
    case "SAVINGS": return "Savings";
    case "CREDIT": return "Credit";
    default: return type || "Unknown";
  }
};

interface SettingsTabProps {
  tokenId: string;
  tokenData: TokenData;
  onUpdate: () => void;
  activeSection?: 'bank-account';
}

export const SettingsTab = ({ tokenId, tokenData, onUpdate }: SettingsTabProps) => {
  const { toast } = useToast();
  const [loadingBank, setLoadingBank] = useState(false);

  // Bank details
  const [accountNumber, setAccountNumber] = useState('');
  const [accountType, setAccountType] = useState<'CHEQUE' | 'SAVINGS' | 'CREDIT'>('CHEQUE');
  const [bank, setBank] = useState('');
  const [branchCode, setBranchCode] = useState('');

  const hasBankAccount = tokenData.bankAccount !== undefined && tokenData.bankAccount !== null;

  // South African banks with TradeSafe UniversalBranchCode enum values
  const rsaBanks = [
    { name: "ABSA Bank", code: "632005", enumValue: "ABSA" },
    { name: "African Bank", code: "430000", enumValue: "AFRICAN_BANK" },
    { name: "Bidvest Bank", code: "462005", enumValue: "BIDVEST" },
    { name: "Capitec Bank", code: "470010", enumValue: "CAPITEC" },
    { name: "Discovery Bank", code: "679000", enumValue: "DISCOVERY" },
    { name: "FNB (First National Bank)", code: "250655", enumValue: "FNB" },
    { name: "Investec Bank", code: "580105", enumValue: "INVESTEC" },
    { name: "Nedbank", code: "198765", enumValue: "NEDBANK" },
    { name: "Standard Bank", code: "051001", enumValue: "STANDARD" },
    { name: "TymeBank", code: "678910", enumValue: "TYMEBANK" },
    { name: "Grindrod Bank", code: "584000", enumValue: "GRINDROD" },
    { name: "Sasfin Bank", code: "683000", enumValue: "SASFIN" },
    { name: "Mercantile Bank", code: "450105", enumValue: "MERCANTILE" },
    { name: "Bank Zero", code: "888000", enumValue: "BANK_ZERO" },
  ];

  const handleBankChange = (selectedBankEnum: string) => {
    setBank(selectedBankEnum);
    // Auto-populate branch code based on selected bank
    const bankData = rsaBanks.find(b => b.enumValue === selectedBankEnum);
    if (bankData) {
      setBranchCode(bankData.code);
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
        bank, // This is now the enum value (e.g., "CAPITEC")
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
    <Card className="p-4 md:p-6">
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 md:h-5 md:w-5 text-primary" />
          <h3 className="text-base md:text-lg font-semibold">Bank Account Details</h3>
        </div>

        {hasBankAccount ? (
          <>
            {/* Bank Details Summary */}
            <div className="bg-muted/50 rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Building2 className="h-4 w-4 text-primary" />
                Your Bank Details
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Bank</span>
                  <span className="font-medium">
                    {bankDisplayNames[tokenData.bankAccount?.bank || ""] || tokenData.bankAccount?.bank || "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Account Number</span>
                  <span className="font-medium font-mono">
                    {maskAccountNumber(tokenData.bankAccount?.accountNumber || "")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Account Type</span>
                  <span className="font-medium">
                    {getAccountTypeLabel(tokenData.bankAccount?.accountType)}
                  </span>
                </div>
              </div>
            </div>

            <Alert className="rounded-xl">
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
          </>
        ) : (
          <>
            <Alert className="rounded-xl">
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
                      <SelectItem key={bankItem.enumValue} value={bankItem.enumValue}>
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
  );
};