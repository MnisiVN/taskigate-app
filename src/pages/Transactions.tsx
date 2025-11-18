import { useState, useEffect } from "react";
import { Header } from "@/components/Header";
import { TransactionsTab } from "@/components/myoffice/TransactionsTab";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export default function TransactionsPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [tokenId, setTokenId] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTokenId = async () => {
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
        }
      } catch (error) {
        console.error('Error fetching token:', error);
        toast({
          variant: "destructive",
          title: "Error loading transactions",
          description: "Could not load wallet information"
        });
      } finally {
        setLoading(false);
      }
    };

    fetchTokenId();
  }, []);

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
          <h1 className="text-lg font-semibold text-primary-foreground">Transactions</h1>
        </div>
      </div>
      <main className="container mx-auto px-4 py-6 pb-24 md:pb-6 max-w-4xl">
        {loading ? (
          <p className="text-center text-muted-foreground">Loading...</p>
        ) : tokenId ? (
          <TransactionsTab tokenId={tokenId} />
        ) : (
          <p className="text-center text-muted-foreground">Wallet not configured</p>
        )}
      </main>
    </div>
  );
}
