import { BottomNav } from "@/components/BottomNav";
import { SettingsTab } from "@/components/profile/SettingsTab";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { TokenData } from "@/lib/tradeSafeClient";

const Settings = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [tokenId, setTokenId] = useState<string>("");
  const [tokenData, setTokenData] = useState<TokenData | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) {
          navigate("/auth");
          return;
        }

        const { data: profile } = await supabase
          .from("profiles")
          .select("tradesafe_token_id")
          .eq("user_id", session.user.id)
          .single();

        if (profile?.tradesafe_token_id) {
          setTokenId(profile.tradesafe_token_id);
          setTokenData({
            id: profile.tradesafe_token_id,
            balance: 0,
            name: session.user.email || "",
            reference: profile.tradesafe_token_id
          });
        }
      } catch (error) {
        console.error('Failed to load settings:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [navigate]);

  const handleUpdate = async () => {
    // Refresh data after update
    setLoading(true);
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
        {tokenId && tokenData ? (
          <SettingsTab 
            tokenId={tokenId}
            tokenData={tokenData}
            onUpdate={handleUpdate}
          />
        ) : (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Please set up your wallet first</p>
          </div>
        )}
      </div>
      <BottomNav />
    </div>
  );
};

export default Settings;
