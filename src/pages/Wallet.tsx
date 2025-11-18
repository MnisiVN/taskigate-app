import { BottomNav } from "@/components/BottomNav";
import { WalletOverview } from "@/components/profile/WalletOverview";
import { AddFundsTab } from "@/components/profile/AddFundsTab";
import { WithdrawTab } from "@/components/profile/WithdrawTab";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { TokenData } from "@/lib/tradeSafeClient";

const Wallet = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [tokenData, setTokenData] = useState<TokenData | null>(null);
  const [tokenId, setTokenId] = useState<string>("");
  const [userRole, setUserRole] = useState<'client' | 'tasker'>('client');

  useEffect(() => {
    const loadWalletData = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) {
          navigate("/auth");
          return;
        }

        // Get user role
        const { data: roleData } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", session.user.id);
        
        if (roleData && roleData.length > 0) {
          const roles = roleData.map(r => r.role);
          setUserRole(roles.includes('tasker') ? 'tasker' : 'client');
        }

        // Get token data from profile
        const { data: profile } = await supabase
          .from("profiles")
          .select("tradesafe_token_id")
          .eq("user_id", session.user.id)
          .single();

        if (profile?.tradesafe_token_id) {
          setTokenId(profile.tradesafe_token_id);
          // Mock token data for now
          setTokenData({
            id: profile.tradesafe_token_id,
            balance: 0,
            name: session.user.email || "",
            reference: profile.tradesafe_token_id
          });
        }
      } catch (error) {
        console.error('Failed to load wallet data:', error);
        toast({
          variant: "destructive",
          title: "Failed to load wallet",
          description: "Please try again later"
        });
      } finally {
        setLoading(false);
      }
    };

    loadWalletData();
  }, [navigate, toast]);

  const handleRefresh = async () => {
    setLoading(true);
    // Reload wallet data
    await new Promise(resolve => setTimeout(resolve, 1000));
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background pb-20 md:pb-0 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <div className="max-w-2xl mx-auto px-4 py-6">
        <div className="mb-6">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/profile")}
            className="mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Profile
          </Button>
        </div>

        <WalletOverview 
          tokenData={tokenData}
          loading={loading}
          role={userRole}
          onSettings={() => navigate("/settings")}
          onRefresh={handleRefresh}
        />

        {tokenId && (
          <Tabs defaultValue="add-funds" className="mt-6">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="add-funds">Add Funds</TabsTrigger>
              <TabsTrigger value="withdraw">Withdraw</TabsTrigger>
            </TabsList>
            <TabsContent value="add-funds">
              <AddFundsTab tokenId={tokenId} />
            </TabsContent>
            <TabsContent value="withdraw">
              <WithdrawTab 
                tokenId={tokenId} 
                tokenData={tokenData || { id: tokenId, balance: 0 }}
                onWithdrawSuccess={handleRefresh}
              />
            </TabsContent>
          </Tabs>
        )}
      </div>
      <BottomNav />
    </div>
  );
};

export default Wallet;
