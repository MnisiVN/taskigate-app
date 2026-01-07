import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import { RefreshCw, CheckCircle2, AlertTriangle, XCircle, Clock, FileText } from 'lucide-react';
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

interface EscrowDiscrepancy {
  escrowId: string;
  taskId: string;
  taskTitle?: string;
  providerRef: string;
  localStatus: string;
  tradeSafeState: string;
  expectedStatus: string;
  type: 'escrow_status_mismatch' | 'escrow_pending_but_funded' | 'escrow_not_found';
  amount?: number;
}

interface AmendmentDiscrepancy {
  amendmentId: string;
  taskId: string;
  taskTitle?: string;
  tradesafeAmendmentId: string | null;
  localStatus: string;
  tradeSafeState: string | null;
  localProposedRefund?: number | null;
  tradeSafeValue?: number | null;
  type: 'amendment_status_mismatch' | 'amendment_value_mismatch' | 'amendment_not_found' | 'tradesafe_id_missing';
  issueType?: string | null;
  marketplaceDecision?: string | null;
}

interface ReconciliationResult {
  reconciled: number;
  discrepancies: Discrepancy[];
  escrowsChecked: number;
  escrowsReconciled: number;
  escrowDiscrepancies: EscrowDiscrepancy[];
  amendmentsChecked: number;
  amendmentsReconciled: number;
  amendmentDiscrepancies: AmendmentDiscrepancy[];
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
        body: { limit: 50, source: 'manual' },
      });

      if (error) throw error;

      setResult(data as ReconciliationResult);

      const totalDiscrepancies = 
        (data.discrepancies?.length || 0) + 
        (data.escrowDiscrepancies?.length || 0) + 
        (data.amendmentDiscrepancies?.length || 0);

      if (totalDiscrepancies === 0 && data.errors?.length === 0) {
        toast.success(`Reconciliation complete: All records matched`);
      } else if (totalDiscrepancies > 0) {
        toast.warning(`Found ${totalDiscrepancies} discrepancies`);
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

  const getEscrowTypeBadge = (type: string) => {
    switch (type) {
      case 'escrow_status_mismatch':
        return <Badge className="bg-amber-500/20 text-amber-600 border-amber-500/30">Status Mismatch</Badge>;
      case 'escrow_pending_but_funded':
        return <Badge className="bg-orange-500/20 text-orange-600 border-orange-500/30">Pending but Funded</Badge>;
      case 'escrow_not_found':
        return <Badge variant="destructive">Not Found</Badge>;
      default:
        return <Badge>{type}</Badge>;
    }
  };

  const getAmendmentTypeBadge = (type: string) => {
    switch (type) {
      case 'amendment_status_mismatch':
        return <Badge className="bg-amber-500/20 text-amber-600 border-amber-500/30">Status Mismatch</Badge>;
      case 'amendment_value_mismatch':
        return <Badge className="bg-orange-500/20 text-orange-600 border-orange-500/30">Value Mismatch</Badge>;
      case 'amendment_not_found':
        return <Badge variant="destructive">Not Found in TS</Badge>;
      case 'tradesafe_id_missing':
        return <Badge className="bg-purple-500/20 text-purple-600 border-purple-500/30">Missing TS ID</Badge>;
      default:
        return <Badge>{type}</Badge>;
    }
  };

  const totalDiscrepancies = result 
    ? (result.discrepancies?.length || 0) + 
      (result.escrowDiscrepancies?.length || 0) + 
      (result.amendmentDiscrepancies?.length || 0)
    : 0;

  const totalReconciled = result
    ? (result.reconciled || 0) + 
      (result.escrowsReconciled || 0) + 
      (result.amendmentsReconciled || 0)
    : 0;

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
              Compare local wallets, escrows & amendments with TradeSafe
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
            <div className="grid grid-cols-4 gap-3">
              <div className="flex items-center gap-2 p-3 rounded-lg bg-green-500/10 border border-green-500/20">
                <CheckCircle2 className="h-6 w-6 text-green-500" />
                <div>
                  <p className="text-xl font-bold">{totalReconciled}</p>
                  <p className="text-xs text-muted-foreground">Matched</p>
                </div>
              </div>
              <div className="flex items-center gap-2 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
                <AlertTriangle className="h-6 w-6 text-amber-500" />
                <div>
                  <p className="text-xl font-bold">{totalDiscrepancies}</p>
                  <p className="text-xs text-muted-foreground">Discrepancies</p>
                </div>
              </div>
              <div className="flex items-center gap-2 p-3 rounded-lg bg-blue-500/10 border border-blue-500/20">
                <FileText className="h-6 w-6 text-blue-500" />
                <div>
                  <p className="text-xl font-bold">{result.amendmentsChecked || 0}</p>
                  <p className="text-xs text-muted-foreground">Amendments</p>
                </div>
              </div>
              <div className="flex items-center gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20">
                <XCircle className="h-6 w-6 text-red-500" />
                <div>
                  <p className="text-xl font-bold">{result.errors?.length || 0}</p>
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

            {/* Wallet Discrepancies List */}
            {result.discrepancies?.length > 0 && (
              <div>
                <h4 className="font-medium mb-2">Wallet Discrepancies ({result.discrepancies.length})</h4>
                <ScrollArea className="h-[150px] rounded-md border">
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

            {/* Escrow Discrepancies List */}
            {result.escrowDiscrepancies?.length > 0 && (
              <div>
                <h4 className="font-medium mb-2">Escrow Discrepancies ({result.escrowDiscrepancies.length})</h4>
                <ScrollArea className="h-[150px] rounded-md border">
                  <div className="p-3 space-y-2">
                    {result.escrowDiscrepancies.map((d, i) => (
                      <div
                        key={i}
                        className="p-3 rounded-lg bg-muted/50 border text-sm space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium truncate max-w-[200px]">
                            {d.taskTitle || d.taskId.slice(0, 8)}
                          </span>
                          {getEscrowTypeBadge(d.type)}
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <span className="text-muted-foreground">Local:</span>{' '}
                            <span className="font-mono">{d.localStatus}</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground">TradeSafe:</span>{' '}
                            <span className="font-mono">{d.tradeSafeState}</span>
                          </div>
                        </div>
                        {d.amount && (
                          <p className="text-xs text-muted-foreground">
                            Amount: {formatCurrency(d.amount)}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </div>
            )}

            {/* Amendment Discrepancies List */}
            {result.amendmentDiscrepancies?.length > 0 && (
              <div>
                <h4 className="font-medium mb-2">Amendment Discrepancies ({result.amendmentDiscrepancies.length})</h4>
                <ScrollArea className="h-[150px] rounded-md border">
                  <div className="p-3 space-y-2">
                    {result.amendmentDiscrepancies.map((d, i) => (
                      <div
                        key={i}
                        className="p-3 rounded-lg bg-muted/50 border text-sm space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium truncate max-w-[180px]">
                            {d.taskTitle || d.taskId.slice(0, 8)}
                          </span>
                          <div className="flex items-center gap-1">
                            {d.issueType && (
                              <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                                {d.issueType}
                              </Badge>
                            )}
                            {getAmendmentTypeBadge(d.type)}
                          </div>
                        </div>
                        {d.type !== 'tradesafe_id_missing' && (
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div>
                              <span className="text-muted-foreground">Local:</span>{' '}
                              <span className="font-mono">{d.localStatus}</span>
                            </div>
                            <div>
                              <span className="text-muted-foreground">TradeSafe:</span>{' '}
                              <span className="font-mono">{d.tradeSafeState || 'N/A'}</span>
                            </div>
                          </div>
                        )}
                        {d.type === 'amendment_value_mismatch' && d.localProposedRefund != null && (
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div>
                              <span className="text-muted-foreground">Local Value:</span>{' '}
                              {formatCurrency(d.localProposedRefund)}
                            </div>
                            <div>
                              <span className="text-muted-foreground">TS Value:</span>{' '}
                              {d.tradeSafeValue != null ? formatCurrency(d.tradeSafeValue) : 'N/A'}
                            </div>
                          </div>
                        )}
                        {d.type === 'tradesafe_id_missing' && (
                          <p className="text-xs text-muted-foreground">
                            Decision: {d.marketplaceDecision} — resolved but missing TradeSafe ID
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </div>
            )}

            {/* Errors List */}
            {result.errors?.length > 0 && (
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