import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Wallet, Plus, ArrowDownToLine, Settings, TrendingUp, Calendar, DollarSign, Lock } from "lucide-react";
import { TokenData } from "@/lib/tradeSafeClient";
import { useWallet } from "@/hooks/useWallet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AddFundsTab } from "./AddFundsTab";
import { WithdrawTab } from "./WithdrawTab";
import { useWalletAnalytics } from "@/hooks/useWalletAnalytics";
import { EarningsAnalytics } from "./EarningsAnalytics";
import { TierProgress } from "./TierProgress";
import { RoleMetrics } from "./RoleMetrics";
import { supabase } from "@/integrations/supabase/client";
import { formatCurrency } from "@/lib/utils";

interface WalletOverviewProps {
  tokenData: TokenData | null;
  loading: boolean;
  role: 'client' | 'tasker';
  onSettings: () => void;
  onRefresh: () => Promise<void>;
}

export const WalletOverview = ({ 
  tokenData, 
  loading, 
  role,
  onSettings,
  onRefresh
}: WalletOverviewProps) => {
  const [addFundsOpen, setAddFundsOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [userId, setUserId] = useState<string | undefined>();
  const [currentTier, setCurrentTier] = useState<"buffalo" | "rhino" | "leopard" | "elephant" | "lion">("buffalo");

  // Get current user
  useEffect(() => {
    const fetchUser = async () => {
      const { data } = await supabase.auth.getUser();
      if (data.user) {
        setUserId(data.user.id);
      }
    };
    fetchUser();
  }, []);

  const { data: analytics, isLoading: analyticsLoading } = useWalletAnalytics(userId, role);
  const { availableBalance, heldBalance } = useWallet();

  // Calculate current tier based on 90-day earnings
  useEffect(() => {
    if (analytics?.taskerMetrics) {
      const earnings = analytics.taskerMetrics.totalEarnings;
      if (earnings >= 75000) setCurrentTier("lion");
      else if (earnings >= 35000) setCurrentTier("elephant");
      else if (earnings >= 15000) setCurrentTier("leopard");
      else if (earnings >= 5000) setCurrentTier("rhino");
      else setCurrentTier("buffalo");
    }
  }, [analytics]);

  if (loading) {
    return (
      <Card className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-muted rounded w-1/3"></div>
          <div className="h-12 bg-muted rounded w-1/2"></div>
        </div>
      </Card>
    );
  }

  // Prefer the local wallet table balance so realtime wallet updates reflect immediately.
  const displayBalance = availableBalance ?? tokenData?.balance ?? 0;
  return (
    <>
      <div className="space-y-6">
        {/* Hero Section - Balance Card */}
        <div className="relative overflow-hidden rounded-2xl border-0 shadow-elevated">
          {/* Animated gradient background */}
          <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary/80 to-accent opacity-90" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-white/10 via-transparent to-transparent" />
          
          <div className="relative px-8 pt-8 pb-4 lg:px-10 lg:pt-10 lg:pb-5">
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 mb-8">
              <div className="space-y-3 flex-1">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-white/20 backdrop-blur-sm">
                    <Wallet className="h-5 w-5 text-white" />
                  </div>
                  <p className="text-sm font-medium text-white/80 uppercase tracking-wide">Available Balance</p>
                </div>
                <h2 className="text-3xl lg:text-4xl font-bold text-white">
                  {formatCurrency(displayBalance)}
                </h2>
                
                {/* Held Balance Display */}
                {(heldBalance || 0) > 0 && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/10 backdrop-blur-sm border border-white/20">
                    <Lock className="h-4 w-4 text-amber-300" />
                    <div>
                      <p className="text-xs text-white/70">In Escrow</p>
                      <p className="text-sm font-semibold text-amber-300">{formatCurrency(heldBalance || 0)}</p>
                    </div>
                  </div>
                )}
                
                {tokenData && (
                  <div className="flex items-center gap-3 text-sm flex-wrap">
                    <div className="px-3 py-1.5 rounded-full bg-white/15 backdrop-blur-sm border border-white/20">
                      <span className="text-white/70">Token: </span>
                      <span className="font-medium text-white">{tokenData.name || tokenData.id}</span>
                    </div>
                    {tokenData.reference && (
                      <div className="px-3 py-1.5 rounded-full bg-white/15 backdrop-blur-sm border border-white/20">
                        <span className="text-white/70">Ref: </span>
                        <span className="font-medium text-white">{tokenData.reference}</span>
                      </div>
                    )}
                  </div>
                )}

                {!tokenData && (
                  <div className="mt-2">
                    <Badge variant="secondary">TradeSafe disconnected</Badge>
                  </div>
                )}
              </div>
              
              {/* Quick Actions - Desktop */}
              <div className="hidden lg:flex gap-4">
                <Button 
                  onClick={() => setAddFundsOpen(true)}
                  size="lg"
                  disabled={!tokenData}
                  className="bg-white text-primary hover:bg-white/90 shadow-card hover:shadow-elevated transition-all min-w-[160px] font-semibold disabled:opacity-60 disabled:cursor-not-allowed"
                  data-add-funds
                >
                  <Plus className="h-5 w-5 mr-2" />
                  Add Funds
                </Button>
                <Button 
                  onClick={() => setWithdrawOpen(true)}
                  variant="outline"
                  size="lg"
                  disabled={!tokenData}
                  className="bg-white/10 border-2 border-white text-white hover:bg-white/20 transition-all min-w-[160px] font-semibold backdrop-blur-sm disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <ArrowDownToLine className="h-5 w-5 mr-2" />
                  Withdraw
                </Button>
              </div>
            </div>

            {/* Quick Actions - Mobile */}
            <div className="flex lg:hidden gap-3">
              <Button 
                onClick={() => setAddFundsOpen(true)}
                size="lg"
                disabled={!tokenData}
                className="flex-1 bg-white text-primary hover:bg-white/90 shadow-card font-semibold disabled:opacity-60 disabled:cursor-not-allowed"
                data-add-funds
              >
                <Plus className="h-5 w-5 mr-2" />
                Add Funds
              </Button>
              <Button 
                onClick={() => setWithdrawOpen(true)}
                variant="outline"
                size="lg"
                disabled={!tokenData}
                className="flex-1 bg-white/10 border-2 border-white text-white hover:bg-white/20 font-semibold backdrop-blur-sm disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <ArrowDownToLine className="h-5 w-5 mr-2" />
                Withdraw
              </Button>
            </div>
          </div>
        </div>

        {/* Analytics Section */}
        {!analyticsLoading && analytics && (
          <div className="space-y-6">
            {/* Earnings Card */}
            <Card className="p-5 shadow-card border-primary/10 hover:shadow-elevated transition-all">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="p-2 rounded-xl bg-gradient-primary shadow-card">
                  <TrendingUp className="h-4 w-4 text-primary-foreground" />
                </div>
                <h3 className="text-base font-semibold">{role === 'tasker' ? 'Earnings Overview' : 'Spending Overview'}</h3>
              </div>
              
              <div className="grid md:grid-cols-3 gap-3">
                <div className="flex items-center justify-between p-3 rounded-lg bg-gradient-to-br from-muted/30 to-muted/10 border border-border/50">
                  <div>
                    <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide mb-0.5">Last 7 Days</p>
                    <p className="text-xl font-bold text-foreground">{new Intl.NumberFormat('en-ZA', {
                      style: 'currency',
                      currency: 'ZAR',
                      minimumFractionDigits: 0,
                      maximumFractionDigits: 0,
                    }).format(analytics.earnings.week)}</p>
                  </div>
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg bg-gradient-to-br from-muted/30 to-muted/10 border border-border/50">
                  <div>
                    <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide mb-0.5">Last 30 Days</p>
                    <p className="text-xl font-bold text-foreground">{new Intl.NumberFormat('en-ZA', {
                      style: 'currency',
                      currency: 'ZAR',
                      minimumFractionDigits: 0,
                      maximumFractionDigits: 0,
                    }).format(analytics.earnings.month)}</p>
                  </div>
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg bg-gradient-to-br from-muted/30 to-muted/10 border border-border/50">
                  <div>
                    <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide mb-0.5">Last 90 Days</p>
                    <p className="text-xl font-bold text-foreground">{new Intl.NumberFormat('en-ZA', {
                      style: 'currency',
                      currency: 'ZAR',
                      minimumFractionDigits: 0,
                      maximumFractionDigits: 0,
                    }).format(analytics.earnings.ninetyDays)}</p>
                  </div>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </div>
              </div>
            </Card>
            
            {role === 'tasker' && analytics.taskerMetrics && (
              <TierProgress
                currentTier={currentTier}
                totalEarnings={analytics.taskerMetrics.totalEarnings}
                completedTasks={analytics.taskerMetrics.completedTasks}
                completionRate={analytics.taskerMetrics.completionRate}
                responseRate={analytics.taskerMetrics.responseRate}
              />
            )}
          </div>
        )}

      </div>

      {/* Add Funds Modal */}
      <Dialog open={addFundsOpen} onOpenChange={setAddFundsOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Funds to Wallet</DialogTitle>
            <DialogDescription>
              Securely deposit funds to your wallet for seamless transactions
            </DialogDescription>
          </DialogHeader>
          {tokenData ? (
            <AddFundsTab tokenId={tokenData.id} />
          ) : (
            <div className="text-sm text-muted-foreground">
              TradeSafe is currently unavailable for this wallet.
            </div>
          )}
        </DialogContent>
      </Dialog>


      {/* Withdraw Modal */}
      <Dialog open={withdrawOpen} onOpenChange={setWithdrawOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Withdraw Funds</DialogTitle>
            <DialogDescription>
              Request a withdrawal from your wallet balance
            </DialogDescription>
          </DialogHeader>
          {tokenData ? (
            <WithdrawTab 
              tokenId={tokenData.id}
              tokenData={tokenData}
              onWithdrawSuccess={async () => {
                setWithdrawOpen(false);
                await onRefresh();
              }}
            />
          ) : (
            <div className="text-sm text-muted-foreground">
              TradeSafe is currently unavailable for this wallet.
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};