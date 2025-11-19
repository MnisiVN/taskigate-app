import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AddFundsTab } from "@/components/profile/AddFundsTab";
import { WithdrawTab } from "@/components/profile/WithdrawTab";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { tradeSafeClient } from "@/lib/tradeSafeClient";
import { Wallet as WalletIcon, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Skeleton } from "@/components/ui/skeleton";

const Wallet = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, profile } = useAuth();
  const [tokenId, setTokenId] = useState<string>("");
  const [tokenData, setTokenData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  // Get balance from TradeSafe token
  const balance = tokenData?.balance || 0;

  useEffect(() => {
    fetchWalletData();
  }, []);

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
        const tokenInfo = await tradeSafeClient.getToken(profile.tradesafe_token_id);
        
        if (!tokenInfo) {
          throw new Error('Failed to fetch token data from TradeSafe');
        }
        
        setTokenData(tokenInfo);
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

  return (
    <div className="min-h-screen bg-background">
      {/* Simple Header with Back Button */}
      <div className="bg-background border-b border-border sticky top-0 z-10">
        <div className="flex items-center gap-2 p-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/profile')}
            className="shrink-0 h-9 w-9"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <span className="text-base font-normal text-foreground">Wallet</span>
        </div>
      </div>
      
      <main className="max-w-2xl mx-auto px-4 py-6 pb-6">
        {/* Balance Card */}
        <Card className="p-6 mb-6 bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-primary/10 rounded-lg">
              <WalletIcon className="h-5 w-5 text-primary" />
            </div>
            <span className="text-sm text-muted-foreground font-medium">Available Balance</span>
          </div>
          {loading ? (
            <Skeleton className="h-12 w-48" />
          ) : (
            <p className="text-4xl font-bold text-foreground">
              R {balance.toFixed(2)}
            </p>
          )}
        </Card>

        {/* Tabs for Add Funds and Withdraw */}
        <Tabs defaultValue="add" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="add">Add Funds</TabsTrigger>
            <TabsTrigger value="withdraw">Withdraw</TabsTrigger>
          </TabsList>
          
          <TabsContent value="add">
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
                  <p className="text-muted-foreground">
                    Your wallet needs to be set up before you can add funds.
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Please complete your profile setup in Settings.
                  </p>
                </div>
              </Card>
            )}
          </TabsContent>
          
          <TabsContent value="withdraw">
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
                onWithdrawSuccess={fetchWalletData}
              />
            ) : (
              <Card className="p-6">
                <div className="text-center space-y-3">
                  <p className="text-muted-foreground">
                    Your wallet needs to be set up before you can withdraw funds.
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Please complete your profile setup in Settings.
                  </p>
                </div>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default Wallet;
