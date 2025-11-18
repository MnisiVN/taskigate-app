import { Header } from "@/components/Header";
import { BottomNav } from "@/components/BottomNav";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useWallet } from "@/hooks/useWallet";
import { useWalletAnalytics } from "@/hooks/useWalletAnalytics";
import { useAuth } from "@/contexts/AuthContext";
import { Wallet as WalletIcon, ArrowUpRight, ArrowDownLeft, Plus } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const Wallet = () => {
  const { user, profile } = useAuth();
  const { wallet, loading: walletLoading } = useWallet();
  const role = profile?.role === 'tasker' ? 'tasker' : 'client';
  const { data: analytics, isLoading: analyticsLoading } = useWalletAnalytics(user?.id, role);

  const isLoading = walletLoading || analyticsLoading;

  return (
    <div className="min-h-screen bg-background pb-20">
      <Header />
      
      <main className="container mx-auto px-4 py-6 max-w-2xl">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground mb-2">Wallet & Payments</h1>
          <p className="text-muted-foreground">Manage your funds and payment methods</p>
        </div>

        {/* Balance Card */}
        <Card className="p-6 mb-6 bg-gradient-to-br from-primary/10 to-primary/5">
          <div className="flex items-center gap-3 mb-4">
            <div className="h-12 w-12 rounded-full bg-primary/20 flex items-center justify-center">
              <WalletIcon className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Available Balance</p>
              {isLoading ? (
                <Skeleton className="h-8 w-32 mt-1" />
              ) : (
                <p className="text-3xl font-bold text-foreground">
                  R {wallet?.balance?.toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}
                </p>
              )}
            </div>
          </div>
          
          <div className="flex gap-3">
            <Button className="flex-1 gap-2">
              <Plus className="h-4 w-4" />
              Add Funds
            </Button>
            <Button variant="outline" className="flex-1 gap-2">
              <ArrowUpRight className="h-4 w-4" />
              Withdraw
            </Button>
          </div>
        </Card>

        {/* Quick Stats */}
        {profile?.role === 'tasker' ? (
          <div className="grid grid-cols-2 gap-4 mb-6">
            <Card className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <ArrowDownLeft className="h-4 w-4 text-green-500" />
                <p className="text-sm text-muted-foreground">This Month</p>
              </div>
              {isLoading ? (
                <Skeleton className="h-7 w-24" />
              ) : (
                <p className="text-2xl font-bold text-foreground">
                  R {analytics?.earnings?.month?.toLocaleString('en-ZA', { minimumFractionDigits: 2 }) || '0.00'}
                </p>
              )}
            </Card>
            
            <Card className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <ArrowDownLeft className="h-4 w-4 text-green-500" />
                <p className="text-sm text-muted-foreground">Last 7 Days</p>
              </div>
              {isLoading ? (
                <Skeleton className="h-7 w-24" />
              ) : (
                <p className="text-2xl font-bold text-foreground">
                  R {analytics?.earnings?.week?.toLocaleString('en-ZA', { minimumFractionDigits: 2 }) || '0.00'}
                </p>
              )}
            </Card>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 mb-6">
            <Card className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <ArrowUpRight className="h-4 w-4 text-red-500" />
                <p className="text-sm text-muted-foreground">This Month</p>
              </div>
              {isLoading ? (
                <Skeleton className="h-7 w-24" />
              ) : (
                <p className="text-2xl font-bold text-foreground">
                  R {analytics?.earnings?.month?.toLocaleString('en-ZA', { minimumFractionDigits: 2 }) || '0.00'}
                </p>
              )}
            </Card>
            
            <Card className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <ArrowUpRight className="h-4 w-4 text-red-500" />
                <p className="text-sm text-muted-foreground">Last 7 Days</p>
              </div>
              {isLoading ? (
                <Skeleton className="h-7 w-24" />
              ) : (
                <p className="text-2xl font-bold text-foreground">
                  R {analytics?.earnings?.week?.toLocaleString('en-ZA', { minimumFractionDigits: 2 }) || '0.00'}
                </p>
              )}
            </Card>
          </div>
        )}

        {/* Payment Methods */}
        <Card className="p-6">
          <h2 className="text-lg font-semibold mb-4">Payment Methods</h2>
          <div className="text-center py-8 text-muted-foreground">
            <p>No payment methods added yet</p>
            <Button variant="outline" className="mt-4">
              Add Payment Method
            </Button>
          </div>
        </Card>
      </main>

      <BottomNav />
    </div>
  );
};

export default Wallet;
