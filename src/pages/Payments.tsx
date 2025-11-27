import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Wallet as WalletIcon, Plus, ArrowUpRight, Shield, Clock, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/AuthContext";
import { useWallet } from "@/hooks/useWallet";
import { supabase } from "@/integrations/supabase/client";
import { tradeSafeClient } from "@/lib/tradeSafeClient";
import { AddFundsTab } from "@/components/profile/AddFundsTab";
import { WithdrawTab } from "@/components/profile/WithdrawTab";
import { formatDistanceToNow } from "date-fns";
import { BottomNav } from "@/components/BottomNav";

const Payments = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { wallet, loading: walletLoading } = useWallet();
  const [tokenId, setTokenId] = useState<string>("");
  const [tokenData, setTokenData] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPaymentData();
  }, []);

  const fetchPaymentData = async () => {
    try {
      if (!user) return;

      // Fetch TradeSafe token
      const { data: profileData } = await supabase
        .from('profiles')
        .select('tradesafe_token_id')
        .eq('user_id', user.id)
        .single();

      if (profileData?.tradesafe_token_id) {
        setTokenId(profileData.tradesafe_token_id);
        const tokenInfo = await tradeSafeClient.getToken(profileData.tradesafe_token_id);
        setTokenData(tokenInfo);
      }

      // Fetch recent transactions
      if (wallet) {
        const { data: ledgerData } = await supabase
          .from('wallet_ledger')
          .select('*')
          .eq('wallet_id', wallet.id)
          .order('created_at', { ascending: false })
          .limit(10);

        setTransactions(ledgerData || []);
      }
    } catch (error) {
      console.error('Error fetching payment data:', error);
    } finally {
      setLoading(false);
    }
  };

  const balance = tokenData?.balance || wallet?.balance || 0;

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case 'top_up':
      case 'deposit':
        return <Plus className="w-4 h-4 text-green-500" />;
      case 'withdrawal':
      case 'fee':
        return <ArrowUpRight className="w-4 h-4 text-red-500" />;
      default:
        return <CheckCircle2 className="w-4 h-4 text-primary" />;
    }
  };

  const getTransactionColor = (type: string) => {
    switch (type) {
      case 'top_up':
      case 'deposit':
      case 'release':
      case 'refund':
        return 'text-green-600';
      case 'withdrawal':
      case 'fee':
        return 'text-red-600';
      default:
        return 'text-foreground';
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col pb-20">
      {/* Header */}
      <div className="bg-background border-b border-border sticky top-0 z-10">
        <div className="flex items-center gap-2 px-4 py-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
            className="shrink-0 h-9 w-9"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-lg font-semibold text-foreground">Payments</h1>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {/* Balance Card */}
        <Card className="p-5 bg-gradient-to-br from-primary/10 via-primary/5 to-background border-primary/20">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2.5 bg-primary/10 rounded-xl">
              <WalletIcon className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1">
              <p className="text-xs text-muted-foreground font-medium">Available Balance</p>
              {loading || walletLoading ? (
                <Skeleton className="h-8 w-32 mt-1" />
              ) : (
                <p className="text-3xl font-bold text-foreground mt-0.5">
                  R {balance.toFixed(2)}
                </p>
              )}
            </div>
          </div>
          
          {/* Security Badge */}
          <div className="flex items-center gap-2 mt-4 p-2.5 bg-background/50 rounded-lg">
            <Shield className="w-4 h-4 text-green-600" />
            <span className="text-xs text-muted-foreground">
              Protected by TradeSafe Escrow
            </span>
          </div>
        </Card>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 gap-3">
          <Card className="p-4 hover:shadow-md transition-shadow cursor-pointer border-2" onClick={() => document.getElementById('add-funds-tab')?.click()}>
            <div className="flex flex-col items-center text-center gap-2">
              <div className="p-3 bg-primary/10 rounded-full">
                <Plus className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-sm font-semibold">Add Funds</p>
                <p className="text-xs text-muted-foreground">Deposit money</p>
              </div>
            </div>
          </Card>
          
          <Card className="p-4 hover:shadow-md transition-shadow cursor-pointer border-2" onClick={() => document.getElementById('withdraw-tab')?.click()}>
            <div className="flex flex-col items-center text-center gap-2">
              <div className="p-3 bg-primary/10 rounded-full">
                <ArrowUpRight className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-sm font-semibold">Withdraw</p>
                <p className="text-xs text-muted-foreground">Cash out funds</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Tabs Section */}
        <Tabs defaultValue="transactions" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="transactions">Transactions</TabsTrigger>
            <TabsTrigger value="add" id="add-funds-tab">Add Funds</TabsTrigger>
            <TabsTrigger value="withdraw" id="withdraw-tab">Withdraw</TabsTrigger>
          </TabsList>

          {/* Transactions Tab */}
          <TabsContent value="transactions" className="mt-4 space-y-3">
            {loading ? (
              <Card className="p-4 space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-3">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                    <Skeleton className="h-5 w-16" />
                  </div>
                ))}
              </Card>
            ) : transactions.length === 0 ? (
              <Card className="p-8 text-center">
                <Clock className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">No transactions yet</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Your payment history will appear here
                </p>
              </Card>
            ) : (
              <Card className="divide-y">
                {transactions.map((transaction) => (
                  <div key={transaction.id} className="p-4 flex items-center gap-3 hover:bg-muted/30 transition-colors">
                    <div className="p-2 bg-muted rounded-full">
                      {getTransactionIcon(transaction.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium capitalize">
                        {transaction.type.replace('_', ' ')}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(transaction.created_at), { addSuffix: true })}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className={`text-sm font-semibold ${getTransactionColor(transaction.type)}`}>
                        {['withdrawal', 'fee'].includes(transaction.type) ? '-' : '+'}
                        R {Math.abs(transaction.amount).toFixed(2)}
                      </p>
                      <Badge variant="outline" className="text-[10px] mt-1">
                        {transaction.currency}
                      </Badge>
                    </div>
                  </div>
                ))}
              </Card>
            )}
          </TabsContent>

          {/* Add Funds Tab */}
          <TabsContent value="add" className="mt-4">
            {loading ? (
              <Card className="p-6 space-y-4">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </Card>
            ) : tokenId ? (
              <AddFundsTab tokenId={tokenId} />
            ) : (
              <Card className="p-6">
                <div className="text-center space-y-3">
                  <Shield className="w-12 h-12 text-muted-foreground mx-auto" />
                  <p className="text-sm text-muted-foreground">
                    Complete your profile setup to add funds
                  </p>
                  <Button onClick={() => navigate('/settings')} variant="outline" size="sm">
                    Go to Settings
                  </Button>
                </div>
              </Card>
            )}
          </TabsContent>

          {/* Withdraw Tab */}
          <TabsContent value="withdraw" className="mt-4">
            {loading ? (
              <Card className="p-6 space-y-4">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </Card>
            ) : tokenId && tokenData ? (
              <WithdrawTab 
                tokenId={tokenId} 
                tokenData={tokenData}
                onWithdrawSuccess={fetchPaymentData}
              />
            ) : (
              <Card className="p-6">
                <div className="text-center space-y-3">
                  <Shield className="w-12 h-12 text-muted-foreground mx-auto" />
                  <p className="text-sm text-muted-foreground">
                    Complete your profile setup to withdraw funds
                  </p>
                  <Button onClick={() => navigate('/settings')} variant="outline" size="sm">
                    Go to Settings
                  </Button>
                </div>
              </Card>
            )}
          </TabsContent>
        </Tabs>

        {/* Security Info */}
        <Card className="p-4 bg-muted/30">
          <div className="flex items-start gap-3">
            <Shield className="w-5 h-5 text-primary mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium mb-1">Secure Payments</p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                All transactions are protected by TradeSafe escrow. Your funds are held securely until task completion.
              </p>
            </div>
          </div>
        </Card>
      </div>

      <BottomNav />
    </div>
  );
};

export default Payments;
