import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useWallet } from "@/hooks/useWallet";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ArrowDownLeft, ArrowUpRight, Loader2, ArrowLeft } from "lucide-react";
import { format } from "date-fns";
import { useNavigate } from "react-router-dom";

const Transactions = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { wallet } = useWallet();

  const { data: transactions, isLoading } = useQuery({
    queryKey: ['wallet-transactions', wallet?.id],
    queryFn: async () => {
      if (!wallet?.id) return [];
      
      const { data, error } = await supabase
        .from('wallet_ledger')
        .select('*')
        .eq('wallet_id', wallet.id)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data;
    },
    enabled: !!wallet?.id,
  });

  const getTransactionIcon = (type: string) => {
    if (type === 'deposit' || type === 'release' || type === 'refund' || type === 'top_up') {
      return <ArrowDownLeft className="h-5 w-5 text-green-500" />;
    }
    return <ArrowUpRight className="h-5 w-5 text-red-500" />;
  };

  const getTransactionLabel = (type: string) => {
    const labels: Record<string, string> = {
      top_up: 'Top Up',
      deposit: 'Deposit',
      release: 'Payment Received',
      refund: 'Refund',
      withdrawal: 'Withdrawal',
      fee: 'Fee',
    };
    return labels[type] || type;
  };

  return (
    <div className="min-h-screen bg-background">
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
          <h1 className="text-lg font-semibold text-primary-foreground">Transactions</h1>
        </div>
      </div>
      
      <main className="container mx-auto px-4 py-6 max-w-2xl">

        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : transactions && transactions.length > 0 ? (
          <Card className="divide-y">
            {transactions.map((transaction) => (
              <div key={transaction.id} className="p-4 flex items-center gap-4">
                <div className="h-10 w-10 rounded-full bg-accent/50 flex items-center justify-center shrink-0">
                  {getTransactionIcon(transaction.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-foreground">
                    {getTransactionLabel(transaction.type)}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {format(new Date(transaction.created_at), 'MMM d, yyyy • h:mm a')}
                  </p>
                </div>
                <div className="text-right">
                  <p className={`font-semibold ${
                    transaction.type === 'deposit' || transaction.type === 'release' || transaction.type === 'refund' || transaction.type === 'top_up'
                      ? 'text-green-600'
                      : 'text-red-600'
                  }`}>
                    {transaction.type === 'deposit' || transaction.type === 'release' || transaction.type === 'refund' || transaction.type === 'top_up' ? '+' : '-'}
                    R {Math.abs(Number(transaction.amount)).toLocaleString('en-ZA', { minimumFractionDigits: 2 })}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {transaction.currency}
                  </p>
                </div>
              </div>
            ))}
          </Card>
        ) : (
          <Card className="p-12 text-center">
            <p className="text-muted-foreground">No transactions yet</p>
          </Card>
        )}
      </main>
    </div>
  );
};

export default Transactions;
