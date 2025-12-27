import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { 
  ChevronLeft, 
  ChevronRight, 
  RefreshCw,
  ArrowUpRight,
  ArrowDownLeft,
  Minus
} from 'lucide-react';
import { usePlatformWalletStatement } from '@/hooks/useAdminPlatformWallet';
import { format } from 'date-fns';

interface PlatformWalletHistoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('en-ZA', {
    style: 'currency',
    currency: 'ZAR',
    minimumFractionDigits: 2,
  }).format(value); // TradeSafe returns ZAR, not cents
};

const getTransactionIcon = (type: string) => {
  const lowerType = type.toLowerCase();
  if (lowerType.includes('credit') || lowerType.includes('deposit') || lowerType.includes('fee')) {
    return <ArrowDownLeft className="h-4 w-4 text-green-500" />;
  }
  if (lowerType.includes('debit') || lowerType.includes('withdraw') || lowerType.includes('payout')) {
    return <ArrowUpRight className="h-4 w-4 text-red-500" />;
  }
  return <Minus className="h-4 w-4 text-muted-foreground" />;
};

const getStatusBadge = (status: string) => {
  const lowerStatus = status.toLowerCase();
  if (lowerStatus === 'completed' || lowerStatus === 'success') {
    return <Badge variant="default" className="bg-green-500/10 text-green-600 border-green-500/20">Completed</Badge>;
  }
  if (lowerStatus === 'pending') {
    return <Badge variant="secondary">Pending</Badge>;
  }
  if (lowerStatus === 'failed') {
    return <Badge variant="destructive">Failed</Badge>;
  }
  return <Badge variant="outline">{status}</Badge>;
};

export function PlatformWalletHistoryDialog({ open, onOpenChange }: PlatformWalletHistoryDialogProps) {
  const [page, setPage] = useState(1);
  const limit = 15;
  
  const { data, isLoading, error, refetch, isFetching } = usePlatformWalletStatement(limit, page);

  const transactions = data?.transactions || [];
  const pagination = data?.pagination;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh]">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle>Platform Wallet History</DialogTitle>
              <DialogDescription>
                Transaction history from TradeSafe
              </DialogDescription>
            </div>
            <Button 
              variant="ghost" 
              size="icon"
              onClick={() => refetch()}
              disabled={isFetching}
            >
              <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </DialogHeader>

        <ScrollArea className="h-[500px]">
          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 10 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : error ? (
            <div className="text-center py-8 text-muted-foreground">
              <p>Failed to load transaction history</p>
              <Button 
                variant="link" 
                onClick={() => refetch()}
                className="mt-2"
              >
                Try again
              </Button>
            </div>
          ) : transactions.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No transactions found
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[50px]"></TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead className="text-right">Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map((tx, index) => (
                  <TableRow key={`${tx.reference}-${index}`}>
                    <TableCell>
                      {getTransactionIcon(tx.type)}
                    </TableCell>
                    <TableCell className="font-medium">
                      {tx.type}
                    </TableCell>
                    <TableCell className={
                      tx.type.toLowerCase().includes('credit') || tx.type.toLowerCase().includes('fee')
                        ? 'text-green-600 font-medium'
                        : tx.type.toLowerCase().includes('debit') || tx.type.toLowerCase().includes('withdraw')
                        ? 'text-red-600 font-medium'
                        : ''
                    }>
                      {formatCurrency(tx.amount)}
                    </TableCell>
                    <TableCell>
                      {getStatusBadge(tx.status)}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm max-w-[150px] truncate">
                      {tx.reference || tx.description || '-'}
                    </TableCell>
                    <TableCell className="text-right text-sm text-muted-foreground">
                      {tx.createdAt ? format(new Date(tx.createdAt), 'MMM d, yyyy HH:mm') : '-'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </ScrollArea>

        {/* Pagination */}
        {pagination && pagination.lastPage > 1 && (
          <div className="flex items-center justify-between border-t pt-4">
            <p className="text-sm text-muted-foreground">
              Page {pagination.currentPage} of {pagination.lastPage} ({pagination.total} total)
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1 || isFetching}
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(p => p + 1)}
                disabled={!pagination.hasMorePages || isFetching}
              >
                Next
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
