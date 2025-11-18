import { useState, useEffect } from "react";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Wallet as WalletIcon } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AddFundsTab } from "@/components/myoffice/AddFundsTab";
import { WithdrawTab } from "@/components/myoffice/WithdrawTab";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { tradeSafeClient } from "@/lib/tradeSafeClient";

export default function WalletPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [balance, setBalance] = useState<number>(0);
  const [tokenId, setTokenId] = useState<string>("");
  const [tokenData, setTokenData] = useState<any>(null);

  useEffect(() => {
    fetchWalletData();
  }, []);

  const fetchWalletData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('tradesafe_token_id')
        .eq('user_id', user.id)
        .single();

      if (profile?.tradesafe_token_id) {
        setTokenId(profile.tradesafe_token_id);
        const tokenInfo = await tradeSafeClient.getToken(profile.tradesafe_token_id);
        setTokenData(tokenInfo);
        setBalance(tokenInfo?.balance || 0);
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
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="hidden md:block">
        <Header />
      </div>
      <div className="md:hidden bg-primary backdrop-blur-sm border-b border-primary-foreground/20 sticky top-0 z-10">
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
      <main className="container mx-auto px-4 py-6 pb-24 md:pb-6">

        <Card className="p-6 mb-6 bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-primary/10 rounded-lg">
              <WalletIcon className="h-5 w-5 text-primary" />
            </div>
            <span className="text-sm text-muted-foreground font-medium">Available Balance</span>
          </div>
          <p className="text-4xl font-bold">R {balance.toFixed(2)}</p>
        </Card>

        <Tabs defaultValue="add" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="add">Add Funds</TabsTrigger>
            <TabsTrigger value="withdraw">Withdraw</TabsTrigger>
          </TabsList>
          <TabsContent value="add">
            <Card className="p-6">
              {tokenId ? (
                <AddFundsTab tokenId={tokenId} />
              ) : (
                <p className="text-center text-muted-foreground">Loading wallet...</p>
              )}
            </Card>
          </TabsContent>
          <TabsContent value="withdraw">
            <Card className="p-6">
              {tokenId && tokenData ? (
                <WithdrawTab 
                  tokenId={tokenId} 
                  tokenData={tokenData}
                  onWithdrawSuccess={fetchWalletData}
                />
              ) : (
                <p className="text-center text-muted-foreground">Loading wallet...</p>
              )}
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
