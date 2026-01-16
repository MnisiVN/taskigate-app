import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Wallet as WalletIcon, Plus, ArrowUpRight, ArrowDownLeft, Shield, Clock, Gift, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription } from "@/components/ui/drawer";
import { AddFundsTab } from "@/components/profile/AddFundsTab";
import { WithdrawTab } from "@/components/profile/WithdrawTab";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { tradeSafeClient } from "@/lib/tradeSafeClient";

import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { ResponsiveShell } from "@/components/layout/ResponsiveShell";
import { useWalletLedger, getLedgerEntryLabel, isReferralReward } from "@/hooks/useWalletLedger";
import { useWallet } from "@/hooks/useWallet";
import { WalletPageSkeleton } from "@/components/skeletons/CommonSkeletons";

const Wallet = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [tokenId, setTokenId] = useState<string>("");
  const [tokenData, setTokenData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [addFundsOpen, setAddFundsOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  
  const { availableBalance, heldBalance } = useWallet();
  // Prefer the local wallet table balance so realtime wallet updates reflect immediately.
  const balance = availableBalance ?? tokenData?.balance ?? 0;

  // Fetch referral rewards from wallet_ledger
  const { data: ledgerEntries = [] } = useWalletLedger(50);

  useEffect(() => {
    fetchWalletData();
  }, []);

  // Fetch transactions from TradeSafe API
  const {
    data: tradeSafeTransactions = [],
    isLoading: transactionsLoading,
    refetch: refetchTransactions
  } = useQuery({
    queryKey: ['tradesafe-transactions', tokenId],
    queryFn: async () => {
      if (!tokenId) return [];
      const txns = await tradeSafeClient.getStatement(tokenId, 100, 1);
      return txns.filter((t: any) => {
        const ref = (t.reference || '').toLowerCase();
        if (ref.includes('deposited funds for transaction')) return false;
        return true;
      }).sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());
    },
    enabled: !!tokenId
  });

  // Merge TradeSafe transactions with referral rewards from ledger
  const transactions = [
    ...ledgerEntries
      .filter(isReferralReward)
      .map(entry => ({
        id: entry.id,
        type: 'CREDIT',
        amount: entry.amount,
        date: entry.created_at,
        description: getLedgerEntryLabel(entry).label,
        sublabel: getLedgerEntryLabel(entry).sublabel,
        isReferralReward: true,
      })),
    ...tradeSafeTransactions.map((t: any) => ({
      ...t,
      isReferralReward: false,
    }))
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const getTransactionIcon = (transaction: any) => {
    if (transaction.isReferralReward) {
      return <Gift className="w-4 h-4 text-primary" />;
    }
    if (transaction.type === 'CREDIT') {
      return <ArrowDownLeft className="w-4 h-4 text-success" />;
    }
    return <ArrowUpRight className="w-4 h-4 text-destructive" />;
  };

  const getTransactionBgColor = (transaction: any) => {
    if (transaction.isReferralReward) {
      return 'bg-violet-500/10';
    }
    return 'bg-muted/30';
  };

  const fetchWalletData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate("/auth");
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('tradesafe_token_id')
        .eq('user_id', user.id)
        .single();

      if (profile?.tradesafe_token_id) {
        setTokenId(profile.tradesafe_token_id);

        // TradeSafe may temporarily fail or the token may be missing on the provider;
        // we still want to show the in-app wallet balance instead of zeroing the UI.
        const tokenInfo = await tradeSafeClient.getToken(profile.tradesafe_token_id);
        if (tokenInfo) {
          setTokenData(tokenInfo);
        } else {
          setTokenData(null);
          toast({
            title: "TradeSafe unavailable",
            description: "Showing your in-app wallet balance while we reconnect TradeSafe.",
          });
        }
      }
    } catch (error) {
      console.error('Error fetching wallet:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load wallet data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <ResponsiveShell hideBottomNav>
        <WalletPageSkeleton />
      </ResponsiveShell>
    );
  }

  return (
    <ResponsiveShell hideBottomNav>
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        className="min-h-screen bg-background flex flex-col pb-6"
      >
        {/* Mobile Header - Hidden on desktop */}
        <div className="bg-primary text-primary-foreground sticky top-0 z-10 lg:hidden">
          <div className="flex items-center gap-2 px-4 py-3">
            <Button
              variant="outline"
              size="icon"
              onClick={() => navigate(-1)}
              className="h-10 w-10 border-primary-foreground/30 bg-primary/20 text-primary-foreground hover:bg-primary/40"
            >
              <ArrowLeft className="h-6 w-6" />
            </Button>
            <h1 className="text-lg font-semibold">Wallet</h1>
          </div>
        </div>

        {/* Desktop Header */}
        <div className="hidden lg:block border-b border-border bg-card px-6 py-4">
          <h1 className="text-2xl font-bold text-foreground">Wallet</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage your funds and transactions</p>
        </div>
        
        <div className="flex-1 overflow-y-auto px-4 py-4 lg:px-6 lg:py-6">
          <div className="max-w-4xl mx-auto lg:grid lg:grid-cols-2 lg:gap-6 space-y-4 lg:space-y-0">
            {/* Left Column */}
            <div className="space-y-4">
              {/* Balance Card */}
              <Card className="p-5 bg-card rounded-xl">
                <div className="flex items-center gap-3 mb-4">
                  <div className="flex-1">
                    <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Available Balance</p>
                    {loading ? (
                      <p className="text-3xl font-bold text-foreground mt-1">...</p>
                    ) : (
                      <p className="text-3xl font-bold text-foreground mt-1">
                        R {balance.toFixed(2)}
                      </p>
                    )}
                  </div>
                  <div className="p-3 bg-primary/10 rounded-xl">
                    <WalletIcon className="h-6 w-6 text-primary" />
                  </div>
                </div>
                
                {/* Held Balance */}
                {(heldBalance || 0) > 0 && (
                  <div className="flex items-center gap-3 p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl">
                    <Lock className="h-4 w-4 text-amber-600" />
                    <div className="flex-1">
                      <p className="text-xs text-muted-foreground">In Escrow</p>
                      <p className="text-sm font-semibold text-amber-600">R {(heldBalance || 0).toFixed(2)}</p>
                    </div>
                  </div>
                )}
              </Card>

              {/* Quick Actions */}
              <div className="grid grid-cols-2 gap-3">
                <Card 
                  className="p-3 bg-card rounded-xl hover:shadow-md transition-all cursor-pointer active:scale-[0.98]" 
                  onClick={() => setAddFundsOpen(true)}
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-green-500/10 rounded-xl">
                      <Plus className="w-4 h-4 text-green-600" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold">Add Funds</p>
                      <p className="text-xs text-muted-foreground">Deposit money</p>
                    </div>
                  </div>
                </Card>
                
                <Card 
                  className="p-3 bg-card rounded-xl hover:shadow-md transition-all cursor-pointer active:scale-[0.98]" 
                  onClick={() => setWithdrawOpen(true)}
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-primary/10 rounded-xl">
                      <ArrowUpRight className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold">Withdraw</p>
                      <p className="text-xs text-muted-foreground">Cash out funds</p>
                    </div>
                  </div>
                </Card>
              </div>
            </div>

            {/* Right Column - Transactions */}
            <div className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-sm font-semibold text-foreground">Recent Transactions</h2>
                <Button variant="link" size="sm" className="text-xs p-0 h-auto" onClick={() => navigate('/transactions')}>
                  View All
                </Button>
              </div>
              
              {transactionsLoading ? (
                <Card className="p-4 bg-card rounded-xl space-y-3">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="flex items-center gap-3">
                      <Skeleton className="h-10 w-10 rounded-xl" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-3 w-1/2" />
                      </div>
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
                  {transactions.map((transaction: any) => (
                    <div key={transaction.id} className="p-4 flex items-center gap-3 hover:bg-muted/30 transition-colors">
                      <div className={`p-2.5 rounded-xl ${getTransactionBgColor(transaction)}`}>
                        {getTransactionIcon(transaction)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium truncate">
                            {transaction.description || (transaction.type === 'CREDIT' ? 'Payment Received' : 'Payment Sent')}
                          </p>
                          {transaction.isReferralReward && (
                            <Badge variant="secondary" className="bg-violet-500/10 text-violet-600 text-[10px] px-1.5 py-0">
                              Referral
                            </Badge>
                          )}
                        </div>
                        {transaction.sublabel && (
                          <p className="text-xs text-muted-foreground truncate">
                            {transaction.sublabel}
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(transaction.date), 'MMM d, yyyy • h:mm a')}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className={`text-sm font-semibold ${transaction.isReferralReward ? 'text-violet-600' : transaction.type === 'CREDIT' ? 'text-green-600' : 'text-red-600'}`}>
                          {transaction.type === 'CREDIT' ? '+' : '-'}R{Math.abs(transaction.amount).toLocaleString('en-ZA', {
                            minimumFractionDigits: 2
                          })}
                        </p>
                      </div>
                    </div>
                  ))}
                </Card>
              )}
            </div>
          </div>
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
                  <Button 
                    onClick={() => {
                      setAddFundsOpen(false);
                      navigate('/settings');
                    }} 
                    variant="outline" 
                    size="sm"
                  >
                    Go to Settings
                  </Button>
                </div>
              )}
            </div>
          </DrawerContent>
        </Drawer>

        {/* Withdraw Bottom Sheet */}
        <Drawer open={withdrawOpen} onOpenChange={setWithdrawOpen}>
          <DrawerContent className="max-h-[92vh]">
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
                  onWithdrawSuccess={() => {
                    setWithdrawOpen(false);
                    fetchWalletData();
                    refetchTransactions();
                  }}
                />
              ) : (
                <div className="text-center space-y-3 py-6">
                  <Shield className="w-12 h-12 text-muted-foreground mx-auto" />
                  <p className="text-sm text-muted-foreground">
                    Complete your profile setup to withdraw funds
                  </p>
                  <Button 
                    onClick={() => {
                      setWithdrawOpen(false);
                      navigate('/settings');
                    }} 
                    variant="outline" 
                    size="sm"
                  >
                    Go to Settings
                  </Button>
                </div>
              )}
            </div>
          </DrawerContent>
        </Drawer>
      </motion.div>
    </ResponsiveShell>
  );
};

export default Wallet;