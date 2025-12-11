import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Wallet as WalletIcon, Plus, ArrowUpRight, Shield, Clock, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
} from "@/components/ui/drawer";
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
  const [addFundsOpen, setAddFundsOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);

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
      <div className="bg-card border-b border-border sticky top-0 z-10">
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
        <Card className="p-5 bg-card rounded-xl">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-primary/10 rounded-xl">
              <WalletIcon className="h-6 w-6 text-primary" />
            </div>
            <div className="flex-1">
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Available Balance</p>
              {loading || walletLoading ? (
                <p className="text-3xl font-bold text-foreground mt-1">...</p>
              ) : (
                <p className="text-3xl font-bold text-foreground mt-1">
                  R {balance.toFixed(2)}
                </p>
              )}
            </div>
          </div>
          
          {/* Security Badge */}
          <div className="flex items-center gap-2 p-3 bg-success/10 rounded-xl">
            <Shield className="w-4 h-4 text-success" />
            <span className="text-xs text-success font-medium">
              Protected by TradeSafe Escrow
            </span>
          </div>
        </Card>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 gap-3">
          <Card 
            className="p-4 bg-card rounded-xl hover:shadow-md transition-all cursor-pointer active:scale-[0.98]" 
            onClick={() => setAddFundsOpen(true)}
          >
            <div className="flex flex-col items-center text-center gap-2">
              <div className="p-3 bg-green-500/10 rounded-xl">
                <Plus className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm font-semibold">Add Funds</p>
                <p className="text-xs text-muted-foreground">Deposit money</p>
              </div>
            </div>
          </Card>
          
          <Card 
            className="p-4 bg-card rounded-xl hover:shadow-md transition-all cursor-pointer active:scale-[0.98]" 
            onClick={() => setWithdrawOpen(true)}
          >
            <div className="flex flex-col items-center text-center gap-2">
              <div className="p-3 bg-primary/10 rounded-xl">
                <ArrowUpRight className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-sm font-semibold">Withdraw</p>
                <p className="text-xs text-muted-foreground">Cash out funds</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Transactions Section */}
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-foreground px-1">Recent Transactions</h2>
          
          {loading ? (
            <Card className="p-4 bg-card rounded-xl space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="h-10 w-10 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                  <Skeleton className="h-5 w-16" />
                </div>
              ))}
            </Card>
          ) : transactions.length === 0 ? (
            <Card className="p-8 bg-card rounded-xl text-center">
              <Clock className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm font-medium text-foreground">No transactions yet</p>
              <p className="text-xs text-muted-foreground mt-1">
                Your payment history will appear here
              </p>
            </Card>
          ) : (
            <Card className="bg-card rounded-xl overflow-hidden divide-y divide-border">
              {transactions.map((transaction) => (
                <div key={transaction.id} className="p-4 flex items-center gap-3 hover:bg-muted/30 transition-colors">
                  <div className="p-2.5 bg-muted rounded-xl">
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
                    <Badge variant="outline" className="text-[10px] mt-1 rounded-lg">
                      {transaction.currency}
                    </Badge>
                  </div>
                </div>
              ))}
            </Card>
          )}
        </div>

        {/* Security Info */}
        <Card className="p-4 bg-card rounded-xl">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-primary/10 rounded-xl">
              <Shield className="w-4 h-4 text-primary" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold mb-1">Secure Payments</p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                All transactions are protected by TradeSafe escrow. Your funds are held securely until task completion.
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Add Funds Bottom Sheet */}
      <Drawer open={addFundsOpen} onOpenChange={setAddFundsOpen}>
        <DrawerContent className="max-h-[85vh]">
          <DrawerHeader className="text-left">
            <DrawerTitle className="flex items-center gap-2">
              <div className="p-2 bg-green-500/10 rounded-xl">
                <Plus className="w-4 h-4 text-green-600" />
              </div>
              Add Funds
            </DrawerTitle>
            <DrawerDescription>
              Deposit money into your wallet
            </DrawerDescription>
          </DrawerHeader>
          <div className="px-4 pb-6 overflow-y-auto">
            {loading ? (
              <div className="space-y-4">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : tokenId ? (
              <AddFundsTab tokenId={tokenId} />
            ) : (
              <div className="text-center space-y-3 py-6">
                <Shield className="w-12 h-12 text-muted-foreground mx-auto" />
                <p className="text-sm text-muted-foreground">
                  Complete your profile setup to add funds
                </p>
                <Button onClick={() => { setAddFundsOpen(false); navigate('/settings'); }} variant="outline" size="sm">
                  Go to Settings
                </Button>
              </div>
            )}
          </div>
        </DrawerContent>
      </Drawer>

      {/* Withdraw Bottom Sheet */}
      <Drawer open={withdrawOpen} onOpenChange={setWithdrawOpen}>
        <DrawerContent className="max-h-[85vh]">
          <DrawerHeader className="text-left">
            <DrawerTitle className="flex items-center gap-2">
              <div className="p-2 bg-primary/10 rounded-xl">
                <ArrowUpRight className="w-4 h-4 text-primary" />
              </div>
              Withdraw
            </DrawerTitle>
            <DrawerDescription>
              Cash out funds to your bank account
            </DrawerDescription>
          </DrawerHeader>
          <div className="px-4 pb-6 overflow-y-auto">
            {loading ? (
              <div className="space-y-4">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : tokenId && tokenData ? (
              <WithdrawTab 
                tokenId={tokenId} 
                tokenData={tokenData}
                onWithdrawSuccess={() => { setWithdrawOpen(false); fetchPaymentData(); }}
              />
            ) : (
              <div className="text-center space-y-3 py-6">
                <Shield className="w-12 h-12 text-muted-foreground mx-auto" />
                <p className="text-sm text-muted-foreground">
                  Complete your profile setup to withdraw funds
                </p>
                <Button onClick={() => { setWithdrawOpen(false); navigate('/settings'); }} variant="outline" size="sm">
                  Go to Settings
                </Button>
              </div>
            )}
          </div>
        </DrawerContent>
      </Drawer>

      <BottomNav />
    </div>
  );
};

export default Payments;
