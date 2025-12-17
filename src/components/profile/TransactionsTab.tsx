import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowUpRight, ArrowDownLeft, Download, RefreshCw, Gift } from "lucide-react";
import { tradeSafeClient, StatementEntry } from "@/lib/tradeSafeClient";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { useWalletLedger, getLedgerEntryLabel, isReferralReward } from "@/hooks/useWalletLedger";

interface TransactionsTabProps {
  tokenId: string;
}

export const TransactionsTab = ({ tokenId }: TransactionsTabProps) => {
  const { toast } = useToast();
  const [tradeSafeTransactions, setTradeSafeTransactions] = useState<StatementEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'credit' | 'debit' | 'referral'>('all');
  const [page, setPage] = useState(1);

  // Fetch referral rewards from wallet_ledger
  const { data: ledgerEntries = [] } = useWalletLedger(100);

  const loadTransactions = async () => {
    try {
      setLoading(true);
      const data = await tradeSafeClient.getStatement(tokenId, 50, page);
      setTradeSafeTransactions(data);
    } catch (error) {
      console.error('Failed to load transactions:', error);
      toast({
        variant: "destructive",
        title: "Failed to load transactions",
        description: error instanceof Error ? error.message : "Please try again",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTransactions();
  }, [tokenId, page]);

  // Merge TradeSafe transactions with referral rewards
  const allTransactions = [
    ...ledgerEntries
      .filter(isReferralReward)
      .map(entry => ({
        id: entry.id,
        type: 'CREDIT' as const,
        amount: entry.amount,
        createdAt: entry.created_at,
        reference: getLedgerEntryLabel(entry).sublabel,
        status: 'COMPLETED',
        description: getLedgerEntryLabel(entry).label,
        isReferralReward: true,
      })),
    ...tradeSafeTransactions.map(t => ({
      ...t,
      isReferralReward: false,
    }))
  ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const filteredTransactions = allTransactions.filter(t => {
    if (filter === 'all') return true;
    if (filter === 'referral') return t.isReferralReward;
    return t.type.toLowerCase() === filter;
  });

  const exportCSV = () => {
    const headers = ['Date', 'Type', 'Amount', 'Status', 'Reference'];
    const rows = filteredTransactions.map(t => [
      format(new Date(t.createdAt), 'yyyy-MM-dd HH:mm'),
      t.isReferralReward ? 'REFERRAL' : t.type,
      `R ${t.amount.toFixed(2)}`,
      t.status,
      t.reference
    ]);

    const csv = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transactions-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-ZA', {
      style: 'currency',
      currency: 'ZAR'
    }).format(amount);
  };

  return (
    <div className="space-y-3">
      {/* Filters & Actions */}
      <div className="flex items-center justify-between gap-2">
        <Select value={filter} onValueChange={(v: any) => setFilter(v)}>
          <SelectTrigger className="w-[140px] text-sm">
            <SelectValue placeholder="Filter" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-sm">All</SelectItem>
            <SelectItem value="credit" className="text-sm">Credits</SelectItem>
            <SelectItem value="debit" className="text-sm">Debits</SelectItem>
            <SelectItem value="referral" className="text-sm">Referrals</SelectItem>
          </SelectContent>
        </Select>

        <div className="flex gap-1.5">
          <Button 
            variant="outline" 
            size="sm"
            onClick={loadTransactions}
            disabled={loading}
            className="text-xs px-2"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </Button>
          <Button 
            variant="outline" 
            size="sm"
            onClick={exportCSV}
            disabled={filteredTransactions.length === 0}
            className="text-xs px-2"
          >
            <Download className="h-3.5 w-3.5 mr-1" />
            CSV
          </Button>
        </div>
      </div>

      {/* Transactions List */}
      <Card>
      {loading && tradeSafeTransactions.length === 0 ? (
          <div className="p-6 text-center">
            <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-muted-foreground" />
            <p className="text-xs text-muted-foreground">Loading transactions...</p>
          </div>
        ) : filteredTransactions.length === 0 ? (
          <div className="p-6 text-center">
            <p className="text-sm text-muted-foreground">No transactions found</p>
          </div>
        ) : (
          <div className="divide-y">
            {filteredTransactions.map((transaction, idx) => (
              <div key={transaction.id || idx} className="p-3 hover:bg-muted/50 transition-colors">
                <div className="flex items-start sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0 flex-1">
                    <div className={`p-1.5 rounded-full flex-shrink-0 ${
                      transaction.isReferralReward 
                        ? 'bg-violet-500/10'
                        : transaction.type === 'CREDIT' 
                        ? 'bg-green-500/10' 
                        : 'bg-red-500/10'
                    }`}>
                      {transaction.isReferralReward ? (
                        <Gift className="h-3.5 w-3.5 text-violet-600" />
                      ) : transaction.type === 'CREDIT' ? (
                        <ArrowDownLeft className="h-3.5 w-3.5 text-green-600" />
                      ) : (
                        <ArrowUpRight className="h-3.5 w-3.5 text-red-600" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium truncate">
                          {transaction.isReferralReward 
                            ? (transaction as any).description 
                            : transaction.type === 'CREDIT' ? 'Received' : 'Sent'}
                        </p>
                        {transaction.isReferralReward && (
                          <Badge variant="secondary" className="bg-violet-500/10 text-violet-600 text-[10px] px-1.5 py-0">
                            Referral
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground truncate">
                        {transaction.reference}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(transaction.createdAt), 'MMM dd, yyyy HH:mm')}
                      </p>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className={`text-sm font-semibold whitespace-nowrap ${
                      transaction.isReferralReward 
                        ? 'text-violet-600'
                        : transaction.type === 'CREDIT' 
                        ? 'text-green-600' 
                        : 'text-red-600'
                    }`}>
                      {transaction.type === 'CREDIT' ? '+' : '-'}
                      {formatCurrency(Math.abs(transaction.amount))}
                    </p>
                    <Badge 
                      variant={transaction.status === 'COMPLETED' ? 'default' : 'secondary'}
                      className="mt-1 text-xs"
                    >
                      {transaction.status}
                    </Badge>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
