import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import { RefreshCw, CheckCircle2, AlertTriangle, XCircle, Clock } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface Discrepancy {
  userId: string;
  walletId: string;
  tokenId: string;
  localBalance: number;
  localHeldBalance: number;
  tradeSafeBalance: number;
  difference: number;
  type: 'balance_mismatch' | 'token_not_found' | 'missing_transactions';
  details?: string;
}

interface ReconciliationResult {
  reconciled: number;
  discrepancies: Discrepancy[];
  errors: string[];
  startedAt: string;
  completedAt: string;
}

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('en-ZA', {
    style: 'currency',
    currency: 'ZAR',
    minimumFractionDigits: 2,
  }).format(value);
};

export const ReconciliationCard = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<ReconciliationResult | null>(null);

  const runReconciliation = async () => {
    setIsLoading(true);
    setResult(null);

    try {
      const { data, error } = await supabase.functions.invoke('reconcile-tradesafe', {
        body: { limit: 50 },
      });

      if (error) throw error;

      setResult(data as ReconciliationResult);

      if (data.discrepancies?.length === 0 && data.errors?.length === 0) {
        toast.success(`Reconciliation complete: ${data.reconciled} wallets matched`);
      } else if (data.discrepancies?.length > 0) {
        toast.warning(`Found ${data.discrepancies.length} discrepancies`);
      }
    } catch (error) {
      console.error('Reconciliation failed:', error);
      toast.error('Failed to run reconciliation');
    } finally {
      setIsLoading(false);
    }
  };

  const getTypeBadge = (type: string) => {
    switch (type) {
      case 'balance_mismatch':
        return <Badge variant="destructive">Mismatch</Badge>;
      case 'token_not_found':
        return <Badge variant="secondary">Token Not Found</Badge>;
      case 'missing_transactions':
        return <Badge variant="outline">Missing Txns</Badge>;
      default:
        return <Badge>{type}</Badge>;
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <RefreshCw className="h-5 w-5" />
              TradeSafe Reconciliation
            </CardTitle>
            <CardDescription>
              Compare local wallet balances with TradeSafe
            </CardDescription>
          </div>
          <Button onClick={runReconciliation} disabled={isLoading}>
            {isLoading ? (
              <>
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                Running...
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4 mr-2" />
                Reconcile Now
              </>
            )}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading && (
          <div className="space-y-3">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        )}

        {!isLoading && !result && (
          <div className="text-center py-8 text-muted-foreground">
            <RefreshCw className="h-12 w-12 mx-auto mb-3 opacity-20" />
            <p>Click "Reconcile Now" to compare balances</p>
          </div>
        )}

        {result && (
          <div className="space-y-4">
            {/* Summary Stats */}
            <div className="grid grid-cols-3 gap-4">
              <div className="flex items-center gap-3 p-3 rounded-lg bg-green-500/10 border border-green-500/20">
                <CheckCircle2 className="h-8 w-8 text-green-500" />
                <div>
                  <p className="text-2xl font-bold">{result.reconciled}</p>
                  <p className="text-xs text-muted-foreground">Matched</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
                <AlertTriangle className="h-8 w-8 text-amber-500" />
                <div>
                  <p className="text-2xl font-bold">{result.discrepancies.length}</p>
                  <p className="text-xs text-muted-foreground">Discrepancies</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-lg bg-red-500/10 border border-red-500/20">
                <XCircle className="h-8 w-8 text-red-500" />
                <div>
                  <p className="text-2xl font-bold">{result.errors.length}</p>
                  <p className="text-xs text-muted-foreground">Errors</p>
                </div>
              </div>
            </div>

            {/* Timing */}
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="h-4 w-4" />
              <span>
                Completed {format(new Date(result.completedAt), 'PPp')} (
                {((new Date(result.completedAt).getTime() - new Date(result.startedAt).getTime()) / 1000).toFixed(1)}s)
              </span>
            </div>

            {/* Discrepancies List */}
            {result.discrepancies.length > 0 && (
              <div>
                <h4 className="font-medium mb-2">Discrepancies</h4>
                <ScrollArea className="h-[200px] rounded-md border">
                  <div className="p-3 space-y-2">
                    {result.discrepancies.map((d, i) => (
                      <div
                        key={i}
                        className="p-3 rounded-lg bg-muted/50 border text-sm space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <code className="text-xs bg-muted px-2 py-0.5 rounded">
                            {d.userId.slice(0, 8)}...
                          </code>
                          {getTypeBadge(d.type)}
                        </div>
                        {d.type === 'balance_mismatch' && (
                          <div className="grid grid-cols-3 gap-2 text-xs">
                            <div>
                              <span className="text-muted-foreground">Local:</span>{' '}
                              {formatCurrency(d.localBalance + d.localHeldBalance)}
                            </div>
                            <div>
                              <span className="text-muted-foreground">TradeSafe:</span>{' '}
                              {formatCurrency(d.tradeSafeBalance)}
                            </div>
                            <div className="text-amber-600 font-medium">
                              Diff: {formatCurrency(d.difference)}
                            </div>
                          </div>
                        )}
                        {d.details && (
                          <p className="text-xs text-muted-foreground">{d.details}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </div>
            )}

            {/* Errors List */}
            {result.errors.length > 0 && (
              <div>
                <h4 className="font-medium mb-2 text-red-500">Errors</h4>
                <ScrollArea className="h-[100px] rounded-md border border-red-500/20">
                  <div className="p-3 space-y-1">
                    {result.errors.map((err, i) => (
                      <p key={i} className="text-xs text-red-500">
                        {err}
                      </p>
                    ))}
                  </div>
                </ScrollArea>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
