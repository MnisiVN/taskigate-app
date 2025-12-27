import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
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
  Minus,
  ArrowLeft,
  Wallet,
  ExternalLink,
} from 'lucide-react';
import { usePlatformWalletBalance, usePlatformWalletStatement } from '@/hooks/useAdminPlatformWallet';
import { format } from 'date-fns';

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

const PlatformWalletHistory = () => {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const limit = 20;
  
  const { data: balanceData, isLoading: balanceLoading } = usePlatformWalletBalance();
  const { data, isLoading, error, refetch, isFetching } = usePlatformWalletStatement(limit, page);

  const transactions = data?.transactions || [];
  const pagination = data?.pagination;

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header with Back Button */}
        <div className="flex items-center gap-4">
          <Button 
            variant="ghost" 
            size="icon"
            onClick={() => navigate('/admin')}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1">
            <h1 className="text-2xl font-bold">Platform Wallet History</h1>
            <p className="text-muted-foreground text-sm">
              Transaction history from TradeSafe Agent Account
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => refetch()}
              disabled={isFetching}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${isFetching ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button
              variant="outline"
              size="sm"
              asChild
            >
              <a 
                href="https://www.tradesafe.co.za/dashboard" 
                target="_blank" 
                rel="noopener noreferrer"
              >
                <ExternalLink className="h-4 w-4 mr-2" />
                TradeSafe
              </a>
            </Button>
          </div>
        </div>

        {/* Balance Summary Card */}
        <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-xl bg-primary/10">
                  <Wallet className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Current Balance</p>
                  {balanceLoading ? (
                    <Skeleton className="h-8 w-32" />
                  ) : (
                    <p className="text-3xl font-bold text-primary">
                      {formatCurrency(balanceData?.balance || 0)}
                    </p>
                  )}
                </div>
              </div>
              {balanceData?.tokenId && (
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">Token ID</p>
                  <code className="text-xs bg-muted px-2 py-1 rounded">{balanceData.tokenId}</code>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Transactions Table */}
        <Card>
          <CardHeader>
            <CardTitle>Transactions</CardTitle>
            <CardDescription>
              {pagination ? `${pagination.total} total transactions` : 'Loading...'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 10 }).map((_, i) => (
                  <Skeleton key={i} className="h-14 w-full" />
                ))}
              </div>
            ) : error ? (
              <div className="text-center py-12 text-muted-foreground">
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
              <div className="text-center py-12 text-muted-foreground">
                No transactions found
              </div>
            ) : (
              <div className="overflow-x-auto">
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
                        <TableCell className="text-muted-foreground text-sm max-w-[200px] truncate">
                          {tx.reference || tx.description || '-'}
                        </TableCell>
                        <TableCell className="text-right text-sm text-muted-foreground">
                          {tx.createdAt ? format(new Date(tx.createdAt), 'MMM d, yyyy HH:mm') : '-'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}

            {/* Pagination */}
            {pagination && pagination.lastPage > 1 && (
              <div className="flex items-center justify-between border-t pt-4 mt-4">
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
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
};

export default PlatformWalletHistory;
