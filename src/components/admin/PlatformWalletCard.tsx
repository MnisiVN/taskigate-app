import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  Wallet, 
  RefreshCw, 
  ExternalLink,
  History,
  TrendingUp
} from 'lucide-react';
import { usePlatformWalletBalance } from '@/hooks/useAdminPlatformWallet';
import { PlatformWalletHistoryDialog } from './PlatformWalletHistoryDialog';

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('en-ZA', {
    style: 'currency',
    currency: 'ZAR',
    minimumFractionDigits: 2,
  }).format(value); // TradeSafe returns ZAR, not cents
};

export function PlatformWalletCard() {
  const [historyOpen, setHistoryOpen] = useState(false);
  const { data, isLoading, error, refetch, isFetching } = usePlatformWalletBalance();

  return (
    <>
      <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-primary/10">
                <Wallet className="h-5 w-5 text-primary" />
              </div>
              <div>
                <CardTitle className="text-lg">Platform Wallet</CardTitle>
                <CardDescription className="text-xs">
                  TradeSafe Agent Account
                </CardDescription>
              </div>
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
        </CardHeader>
        <CardContent className="space-y-4">
          {isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-32" />
              <Skeleton className="h-4 w-24" />
            </div>
          ) : error ? (
            <div className="text-sm text-destructive">
              Failed to load balance
              <Button 
                variant="link" 
                size="sm" 
                onClick={() => refetch()}
                className="ml-2 p-0 h-auto"
              >
                Retry
              </Button>
            </div>
          ) : (
            <>
              <div>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-bold text-primary">
                    {formatCurrency(data?.balance || 0)}
                  </span>
                  <Badge variant="secondary" className="text-xs">
                    <TrendingUp className="h-3 w-3 mr-1" />
                    Live
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Platform fees collected
                </p>
              </div>

              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="flex-1"
                  onClick={() => setHistoryOpen(true)}
                >
                  <History className="h-4 w-4 mr-2" />
                  View History
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  asChild
                >
                  <a 
                    href="https://www.tradesafe.co.za/dashboard" 
                    target="_blank" 
                    rel="noopener noreferrer"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </Button>
              </div>

              {data?.reference && (
                <p className="text-xs text-muted-foreground border-t pt-2">
                  Token: <code className="bg-muted px-1 rounded">{data.tokenId}</code>
                </p>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <PlatformWalletHistoryDialog 
        open={historyOpen} 
        onOpenChange={setHistoryOpen} 
      />
    </>
  );
}
