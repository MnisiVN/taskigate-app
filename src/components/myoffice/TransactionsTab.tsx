import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowUpRight, ArrowDownLeft, Download, RefreshCw } from "lucide-react";
import { tradeSafeClient, StatementEntry } from "@/lib/tradeSafeClient";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface TransactionsTabProps {
  tokenId: string;
}

export const TransactionsTab = ({ tokenId }: TransactionsTabProps) => {
  const { toast } = useToast();
  const [transactions, setTransactions] = useState<StatementEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'CREDIT' | 'DEBIT'>('all');
  const [page, setPage] = useState(1);

  const loadTransactions = async () => {
    try {
      setLoading(true);
      const data = await tradeSafeClient.getStatement(tokenId, 50, page);
      setTransactions(data);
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

  const filteredTransactions = transactions.filter(t => {
    if (filter === 'all') return true;
    return t.type === filter;
  });

  const exportCSV = () => {
    const headers = ['Date', 'Type', 'Amount', 'Status', 'Reference'];
    const rows = filteredTransactions.map(t => [
      format(new Date(t.createdAt), 'yyyy-MM-dd HH:mm'),
      t.type,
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
            <SelectItem value="CREDIT" className="text-sm">Credits</SelectItem>
            <SelectItem value="DEBIT" className="text-sm">Debits</SelectItem>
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
        {loading ? (
          <div className="p-6 text-center">
            <p className="text-muted-foreground">Loading transactions...</p>
          </div>
        ) : filteredTransactions.length === 0 ? (
          <div className="p-6 text-center">
            <p className="text-muted-foreground">No transactions found</p>
          </div>
        ) : (
          <div className="divide-y">
            {filteredTransactions.map((transaction) => (
              <div key={transaction.id} className="p-4 hover:bg-accent/5 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${
                      transaction.type === 'CREDIT' 
                        ? 'bg-green-100 dark:bg-green-900/20' 
                        : 'bg-red-100 dark:bg-red-900/20'
                    }`}>
                      {transaction.type === 'CREDIT' ? (
                        <ArrowDownLeft className="h-4 w-4 text-green-600 dark:text-green-400" />
                      ) : (
                        <ArrowUpRight className="h-4 w-4 text-red-600 dark:text-red-400" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium">{transaction.reference}</p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(transaction.createdAt), 'MMM d, yyyy • h:mm a')}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`font-semibold ${
                      transaction.type === 'CREDIT' 
                        ? 'text-green-600 dark:text-green-400' 
                        : 'text-red-600 dark:text-red-400'
                    }`}>
                      {transaction.type === 'CREDIT' ? '+' : '-'}{formatCurrency(transaction.amount)}
                    </p>
                    <Badge variant="outline" className="text-xs">
                      {transaction.status}
                    </Badge>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Pagination */}
      {filteredTransactions.length > 0 && (
        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
          >
            Previous
          </Button>
          <span className="text-sm text-muted-foreground">Page {page}</span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage(p => p + 1)}
            disabled={filteredTransactions.length < 50}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
};
