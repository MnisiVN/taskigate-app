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

const Wallet = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [balance, setBalance] = useState<number>(0);
  const [tokenId, setTokenId] = useState<string>("");
  const [tokenData, setTokenData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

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
        setTokenData(tokenInfo);
        if (tokenInfo?.balance) {
          setBalance(tokenInfo.balance);
        }
      }

      const { data: wallet } = await supabase
        .from('wallets')
        .select('balance')
        .eq('user_id', user.id)
        .single();

      if (wallet) {
        setBalance(Number(wallet.balance));
      }
    } catch (error) {
      console.error('Error fetching wallet:', error);
      toast({
        title: "Error",
        description: "Failed to load wallet data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile Header with Back Button */}
      <div className="bg-primary backdrop-blur-sm border-b border-primary-foreground/20 sticky top-0 z-10">
        <div className="flex items-center gap-3 p-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/profile')}
            className="shrink-0 h-9 w-9 text-primary-foreground hover:bg-primary-foreground/10"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-lg font-semibold text-primary-foreground">My Wallet</h1>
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
          <p className="text-4xl font-bold text-foreground">
            R {loading ? "..." : balance.toFixed(2)}
          </p>
        </Card>

        {/* Tabs for Add Funds and Withdraw */}
        <Tabs defaultValue="add" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="add">Add Funds</TabsTrigger>
            <TabsTrigger value="withdraw">Withdraw</TabsTrigger>
          </TabsList>
          
          <TabsContent value="add">
            {loading ? (
              <Card className="p-6">
                <p className="text-center text-muted-foreground">Loading wallet...</p>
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
              <Card className="p-6">
                <p className="text-center text-muted-foreground">Loading wallet...</p>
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
