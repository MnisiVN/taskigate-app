import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AdminDataTable, Column } from '@/components/admin/AdminDataTable';
import { RefreshCw, CheckCircle2, AlertTriangle, XCircle, Clock, FileText, Play, History, Calendar, RefreshCcw, KeyRound, Loader2, User, Wallet, Receipt, ArrowRight, Link as LinkIcon } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { format, formatDistanceToNow } from 'date-fns';
import { Link } from 'react-router-dom';
import type { Database } from '@/integrations/supabase/types';

interface Discrepancy {
  userId: string;
  userName?: string;
  walletId: string;
  tokenId: string;
  localBalance: number;
  localHeldBalance: number;
  tradeSafeBalance: number;
  difference: number;
  type: 'balance_mismatch' | 'token_not_found' | 'missing_transactions' | 'missing_token';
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
  clientId?: string;
  taskerId?: string;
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
  type:
    | 'amendment_status_mismatch'
    | 'amendment_value_mismatch'
    | 'amendment_not_found'
    | 'tradesafe_id_missing';
  issueType?: string | null;
  marketplaceDecision?: string | null;
}

interface ResultSummary {
  walletsReconciled?: number;
  walletDiscrepancies?: number;
  escrowsChecked?: number;
  escrowsReconciled?: number;
  escrowDiscrepancies?: EscrowDiscrepancy[];
  amendmentsChecked?: number;
  amendmentsReconciled?: number;
  amendmentDiscrepancies?: AmendmentDiscrepancy[];
}

interface ReconciliationRun {
  id: string;
  source: string;
  triggered_by: string | null;
  started_at: string;
  completed_at: string | null;
  status: string;
  reconciled: number;
  discrepancies_count: number;
  errors_count: number;
  discrepancies: Discrepancy[];
  errors: string[];
  filters: Record<string, unknown> | null;
  result_summary: ResultSummary | null;
  created_at: string;
}

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('en-ZA', {
    style: 'currency',
    currency: 'ZAR',
    minimumFractionDigits: 2,
  }).format(value);
};

const ReconciliationManagement = () => {
  const queryClient = useQueryClient();
  const [selectedRun, setSelectedRun] = useState<ReconciliationRun | null>(null);
  const [syncingUserId, setSyncingUserId] = useState<string | null>(null);
  const [creatingTokenUserId, setCreatingTokenUserId] = useState<string | null>(null);
  const [syncingAll, setSyncingAll] = useState(false);
  const [syncAllProgress, setSyncAllProgress] = useState({ current: 0, total: 0, success: 0, failed: 0 });
  const [fixingEscrowId, setFixingEscrowId] = useState<string | null>(null);
  const [fixingAllEscrows, setFixingAllEscrows] = useState(false);
  const [fixAllEscrowProgress, setFixAllEscrowProgress] = useState({ current: 0, total: 0, success: 0, failed: 0 });

  // Fetch reconciliation history
  const { data: runs, isLoading: runsLoading } = useQuery({
    queryKey: ['reconciliation-runs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('reconciliation_runs')
        .select('*')
        .order('started_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      // Parse JSON fields and cast to ReconciliationRun[]
      return (data || []).map(run => ({
        ...run,
        discrepancies: Array.isArray(run.discrepancies) ? run.discrepancies as unknown as Discrepancy[] : [],
        errors: Array.isArray(run.errors) ? run.errors as unknown as string[] : [],
        filters: run.filters as Record<string, unknown> | null,
        result_summary: run.result_summary as ResultSummary | null,
      })) as ReconciliationRun[];
    },
  });

  // Run reconciliation mutation
  const runReconciliation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke('reconcile-tradesafe', {
        body: { limit: 100, source: 'manual' },
      });

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['reconciliation-runs'] });

      const totalDiscrepancies =
        (data.discrepancies?.length || 0) +
        (data.escrowDiscrepancies?.length || 0) +
        (data.amendmentDiscrepancies?.length || 0);

      if (totalDiscrepancies === 0 && data.errors?.length === 0) {
        toast.success(
          `Reconciliation complete: ${data.reconciled} wallets, ${data.escrowsReconciled || 0} escrows, ${data.amendmentsReconciled || 0} amendments matched`
        );
      } else if (totalDiscrepancies > 0) {
        toast.warning(`Found ${totalDiscrepancies} discrepancies`);
      }
    },
    onError: (error) => {
      console.error('Reconciliation failed:', error);
      toast.error('Failed to run reconciliation');
    },
  });

  // Sync wallet balance
  const handleSyncWallet = async (userId: string) => {
    setSyncingUserId(userId);
    try {
      const { data, error } = await supabase.functions.invoke('sync-wallet-balance', {
        body: { userId }
      });

      if (error) throw error;

      if (data?.success) {
        toast.success(`Wallet synced: ${data.message}`);
        queryClient.invalidateQueries({ queryKey: ['reconciliation-runs'] });
      } else {
        toast.error(data?.error || 'Sync failed');
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to sync wallet');
    } finally {
      setSyncingUserId(null);
    }
  };

  // Fix escrow status
  const handleFixEscrow = async (escrow: EscrowDiscrepancy) => {
    setFixingEscrowId(escrow.escrowId);
    try {
      // Update the escrow status locally to match what TradeSafe says
        const { error } = await supabase
          .from('escrows')
          .update({ 
            status: escrow.expectedStatus as Database['public']['Enums']['escrow_status'],
            updated_at: new Date().toISOString()
          })
          .eq('id', escrow.escrowId);

      if (error) throw error;

      // Also update task status if needed
      if (escrow.taskId && escrow.expectedStatus === 'escrow_funded') {
        await supabase
          .from('tasks')
          .update({ 
            status: 'funded',
            updated_at: new Date().toISOString()
          })
          .eq('id', escrow.taskId)
          .in('status', ['assigned', 'in_escrow']);
      }

      toast.success(`Escrow status updated to ${escrow.expectedStatus}`);
      queryClient.invalidateQueries({ queryKey: ['reconciliation-runs'] });
    } catch (err: any) {
      toast.error(err.message || 'Failed to fix escrow');
    } finally {
      setFixingEscrowId(null);
    }
  };

  // Fix all escrow mismatches
  const handleFixAllEscrows = async (escrowDiscrepancies: EscrowDiscrepancy[]) => {
    const fixableEscrows = escrowDiscrepancies.filter(e => e.type !== 'escrow_not_found');

    if (fixableEscrows.length === 0) {
      toast.info('No fixable escrow discrepancies');
      return;
    }

    setFixingAllEscrows(true);
    setFixAllEscrowProgress({ current: 0, total: fixableEscrows.length, success: 0, failed: 0 });

    let success = 0;
    let failed = 0;

    for (let i = 0; i < fixableEscrows.length; i++) {
      const e = fixableEscrows[i];
      setFixAllEscrowProgress(prev => ({ ...prev, current: i + 1 }));

      try {
        // Update the escrow status
        const { error } = await supabase
          .from('escrows')
          .update({ 
            status: e.expectedStatus as Database['public']['Enums']['escrow_status'],
            updated_at: new Date().toISOString()
          })
          .eq('id', e.escrowId);

        if (error) throw error;

        // Also update task status if needed
        if (e.taskId && e.expectedStatus === 'escrow_funded') {
          await supabase
            .from('tasks')
            .update({ 
              status: 'funded',
              updated_at: new Date().toISOString()
            })
            .eq('id', e.taskId)
            .in('status', ['assigned', 'in_escrow']);
        }

        // If released, update task to completed
        if (e.taskId && e.expectedStatus === 'released') {
          await supabase
            .from('tasks')
            .update({ 
              status: 'completed',
              updated_at: new Date().toISOString()
            })
            .eq('id', e.taskId)
            .in('status', ['awaiting_review', 'completion_requested', 'in_progress']);
        }

        success++;
      } catch {
        failed++;
      }

      setFixAllEscrowProgress(prev => ({ ...prev, success, failed }));
    }

    setFixingAllEscrows(false);
    queryClient.invalidateQueries({ queryKey: ['reconciliation-runs'] });
    queryClient.invalidateQueries({ queryKey: ['admin-escrows'] });

    if (failed === 0) {
      toast.success(`All ${success} escrows fixed successfully`);
    } else {
      toast.warning(`Fixed ${success} escrows, ${failed} failed`);
    }
  };

  // Sync all balance mismatches
  const handleSyncAll = async (discrepancies: Discrepancy[]) => {
    const syncableDiscrepancies = discrepancies.filter(
      d => d.type === 'balance_mismatch' || d.type === 'missing_transactions'
    );

    if (syncableDiscrepancies.length === 0) {
      toast.info('No balance discrepancies to sync');
      return;
    }

    setSyncingAll(true);
    setSyncAllProgress({ current: 0, total: syncableDiscrepancies.length, success: 0, failed: 0 });

    let success = 0;
    let failed = 0;

    for (let i = 0; i < syncableDiscrepancies.length; i++) {
      const d = syncableDiscrepancies[i];
      setSyncAllProgress(prev => ({ ...prev, current: i + 1 }));

      try {
        const { data, error } = await supabase.functions.invoke('sync-wallet-balance', {
          body: { userId: d.userId }
        });

        if (error || !data?.success) {
          failed++;
        } else {
          success++;
        }
      } catch {
        failed++;
      }

      setSyncAllProgress(prev => ({ ...prev, success, failed }));
    }

    setSyncingAll(false);
    queryClient.invalidateQueries({ queryKey: ['reconciliation-runs'] });
    queryClient.invalidateQueries({ queryKey: ['admin-wallets'] });

    if (failed === 0) {
      toast.success(`All ${success} wallets synced successfully`);
    } else {
      toast.warning(`Synced ${success} wallets, ${failed} failed`);
    }
  };

  // Create TradeSafe token
  const handleCreateToken = async (userId: string) => {
    setCreatingTokenUserId(userId);
    try {
      const { data, error } = await supabase.functions.invoke('admin-create-tradesafe-token', {
        body: { userId }
      });

      if (error) throw error;

      if (data?.success) {
        toast.success('TradeSafe token created successfully');
        queryClient.invalidateQueries({ queryKey: ['reconciliation-runs'] });
      } else {
        toast.error(data?.error || 'Token creation failed');
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to create token');
    } finally {
      setCreatingTokenUserId(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge variant="default" className="bg-green-500">Completed</Badge>;
      case 'running':
        return <Badge variant="secondary">Running</Badge>;
      case 'failed':
        return <Badge variant="destructive">Failed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getSourceBadge = (source: string) => {
    switch (source) {
      case 'manual':
        return <Badge variant="outline">Manual</Badge>;
      case 'scheduled':
        return <Badge variant="secondary">Scheduled</Badge>;
      default:
        return <Badge variant="outline">{source}</Badge>;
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
      case 'missing_token':
        return <Badge className="bg-orange-500 hover:bg-orange-500">No Token</Badge>;
      default:
        return <Badge>{type}</Badge>;
    }
  };

  const getEscrowTypeBadge = (type: string) => {
    switch (type) {
      case 'escrow_pending_but_funded':
        return <Badge variant="destructive">Pending but Funded</Badge>;
      case 'escrow_status_mismatch':
        return <Badge className="bg-amber-500 hover:bg-amber-500">Status Mismatch</Badge>;
      case 'escrow_not_found':
        return <Badge variant="secondary">Not Found</Badge>;
      default:
        return <Badge>{type}</Badge>;
    }
  };

  const getAmendmentTypeBadge = (type: AmendmentDiscrepancy['type']) => {
    switch (type) {
      case 'amendment_status_mismatch':
        return <Badge variant="destructive">Status Mismatch</Badge>;
      case 'amendment_value_mismatch':
        return <Badge variant="outline">Value Mismatch</Badge>;
      case 'amendment_not_found':
        return <Badge variant="secondary">Not Found</Badge>;
      case 'tradesafe_id_missing':
        return <Badge variant="outline">Missing TS ID</Badge>;
      default:
        return <Badge>{type}</Badge>;
    }
  };

  const getEscrowStatusBadge = (status: string) => {
    const statusColors: Record<string, string> = {
      'pending_deposit': 'bg-yellow-500',
      'escrow_funded': 'bg-blue-500',
      'started': 'bg-purple-500',
      'releasable': 'bg-cyan-500',
      'released': 'bg-green-500',
      'refunded': 'bg-gray-500',
      'disputed': 'bg-red-500',
    };
    
    return <Badge className={`${statusColors[status] || 'bg-gray-500'} hover:${statusColors[status] || 'bg-gray-500'}`}>{status}</Badge>;
  };

  // Get action button for discrepancy type
  const getDiscrepancyAction = (d: Discrepancy) => {
    switch (d.type) {
      case 'balance_mismatch':
      case 'missing_transactions':
        return (
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleSyncWallet(d.userId)}
            disabled={syncingUserId === d.userId}
            title="Sync wallet balance with TradeSafe"
          >
            {syncingUserId === d.userId ? (
              <Loader2 className="h-3 w-3 animate-spin mr-1" />
            ) : (
              <RefreshCcw className="h-3 w-3 mr-1" />
            )}
            Sync
          </Button>
        );
      case 'missing_token':
        return (
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleCreateToken(d.userId)}
            disabled={creatingTokenUserId === d.userId}
            title="Create TradeSafe token"
          >
            {creatingTokenUserId === d.userId ? (
              <Loader2 className="h-3 w-3 animate-spin mr-1" />
            ) : (
              <KeyRound className="h-3 w-3 mr-1" />
            )}
            Create Token
          </Button>
        );
      case 'token_not_found':
        return (
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleCreateToken(d.userId)}
            disabled={creatingTokenUserId === d.userId}
            title="Recreate TradeSafe token"
          >
            {creatingTokenUserId === d.userId ? (
              <Loader2 className="h-3 w-3 animate-spin mr-1" />
            ) : (
              <KeyRound className="h-3 w-3 mr-1" />
            )}
            Recreate Token
          </Button>
        );
      default:
        return null;
    }
  };

  const columns: Column<ReconciliationRun>[] = [
    {
      key: 'started_at',
      header: 'Run Time',
      sortable: true,
      render: (run) => (
        <div className="space-y-1">
          <div className="font-medium text-sm">
            {format(new Date(run.started_at), 'MMM d, HH:mm')}
          </div>
          <div className="text-xs text-muted-foreground">
            {formatDistanceToNow(new Date(run.started_at), { addSuffix: true })}
          </div>
        </div>
      ),
    },
    {
      key: 'source',
      header: 'Source',
      render: (run) => getSourceBadge(run.source),
    },
    {
      key: 'status',
      header: 'Status',
      render: (run) => getStatusBadge(run.status),
    },
    {
      key: 'reconciled',
      header: 'Matched',
      sortable: true,
      render: (run) => {
        const escrowsReconciled = run.result_summary?.escrowsReconciled || 0;
        return (
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1" title="Wallets matched">
              <Wallet className="h-3 w-3 text-muted-foreground" />
              <span>{run.reconciled}</span>
            </div>
            <div className="flex items-center gap-1" title="Escrows matched">
              <Receipt className="h-3 w-3 text-muted-foreground" />
              <span>{escrowsReconciled}</span>
            </div>
          </div>
        );
      },
    },
    {
      key: 'discrepancies_count',
      header: 'Discrepancies',
      sortable: true,
      render: (run) => (
        <div className="flex items-center gap-1">
          <AlertTriangle className={`h-4 w-4 ${run.discrepancies_count > 0 ? 'text-amber-500' : 'text-muted-foreground'}`} />
          <span className={run.discrepancies_count > 0 ? 'text-amber-500 font-medium' : ''}>
            {run.discrepancies_count}
          </span>
        </div>
      ),
    },
    {
      key: 'errors_count',
      header: 'Errors',
      sortable: true,
      render: (run) => (
        <div className="flex items-center gap-1">
          <XCircle className={`h-4 w-4 ${run.errors_count > 0 ? 'text-red-500' : 'text-muted-foreground'}`} />
          <span className={run.errors_count > 0 ? 'text-red-500 font-medium' : ''}>
            {run.errors_count}
          </span>
        </div>
      ),
    },
    {
      key: 'duration',
      header: 'Duration',
      render: (run) => {
        if (!run.completed_at) return <span className="text-muted-foreground">-</span>;
        const duration = (new Date(run.completed_at).getTime() - new Date(run.started_at).getTime()) / 1000;
        return <span>{duration.toFixed(1)}s</span>;
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (run) => (
        <Button
          size="sm"
          variant="ghost"
          onClick={(e) => {
            e.stopPropagation();
            setSelectedRun(run);
          }}
        >
          View Details
        </Button>
      ),
    },
  ];

  // Get escrow discrepancies from result_summary
  const getEscrowDiscrepancies = (run: ReconciliationRun): EscrowDiscrepancy[] => {
    return run.result_summary?.escrowDiscrepancies || [];
  };

  const getAmendmentDiscrepancies = (run: ReconciliationRun): AmendmentDiscrepancy[] => {
    return run.result_summary?.amendmentDiscrepancies || [];
  };

  return (
    <>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">TradeSafe Reconciliation</h1>
            <p className="text-muted-foreground">
              Compare local wallet balances and escrow statuses with TradeSafe
            </p>
          </div>
          <Button
            onClick={() => runReconciliation.mutate()}
            disabled={runReconciliation.isPending}
            size="lg"
          >
            {runReconciliation.isPending ? (
              <>
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                Running...
              </>
            ) : (
              <>
                <Play className="h-4 w-4 mr-2" />
                Run Reconciliation
              </>
            )}
          </Button>
        </div>

        {/* Latest Run Summary */}
        {runs && runs.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Latest Run
              </CardTitle>
              <CardDescription>
                {format(new Date(runs[0].started_at), 'PPp')} via {runs[0].source}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <div className="flex items-center gap-3 p-3 rounded-lg bg-green-500/10 border border-green-500/20">
                  <Wallet className="h-6 w-6 text-green-500" />
                  <div>
                    <p className="text-xl font-bold">{runs[0].reconciled}</p>
                    <p className="text-xs text-muted-foreground">Wallets OK</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-lg bg-blue-500/10 border border-blue-500/20">
                  <Receipt className="h-6 w-6 text-blue-500" />
                  <div>
                    <p className="text-xl font-bold">{runs[0].result_summary?.escrowsReconciled || 0}</p>
                    <p className="text-xs text-muted-foreground">Escrows OK</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
                  <AlertTriangle className="h-6 w-6 text-amber-500" />
                  <div>
                    <p className="text-xl font-bold">{runs[0].discrepancies_count}</p>
                    <p className="text-xs text-muted-foreground">Discrepancies</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-lg bg-red-500/10 border border-red-500/20">
                  <XCircle className="h-6 w-6 text-red-500" />
                  <div>
                    <p className="text-xl font-bold">{runs[0].errors_count}</p>
                    <p className="text-xs text-muted-foreground">Errors</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-lg bg-muted border">
                  <Calendar className="h-6 w-6 text-muted-foreground" />
                  <div>
                    <p className="text-xl font-bold">{runs.length}</p>
                    <p className="text-xs text-muted-foreground">Total Runs</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Run History */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="h-5 w-5" />
              Reconciliation History
            </CardTitle>
            <CardDescription>
              All reconciliation runs including manual and scheduled jobs
            </CardDescription>
          </CardHeader>
          <CardContent>
            {runsLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : (
              <AdminDataTable
                columns={columns}
                data={runs || []}
                searchPlaceholder="Search runs..."
                searchKey="status"
              />
            )}
          </CardContent>
        </Card>

        {/* Selected Run Details Modal */}
        {selectedRun && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Run Details</CardTitle>
                  <CardDescription>
                    {format(new Date(selectedRun.started_at), 'PPp')}
                  </CardDescription>
                </div>
                <Button variant="ghost" onClick={() => setSelectedRun(null)}>
                  Close
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <Tabs defaultValue="wallets" className="w-full">
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="wallets" className="flex items-center gap-2">
                    <Wallet className="h-4 w-4" />
                    Wallets ({selectedRun.discrepancies?.length || 0})
                  </TabsTrigger>
                  <TabsTrigger value="escrows" className="flex items-center gap-2">
                    <Receipt className="h-4 w-4" />
                    Escrows ({getEscrowDiscrepancies(selectedRun).length})
                  </TabsTrigger>
                  <TabsTrigger value="amendments" className="flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Amendments ({getAmendmentDiscrepancies(selectedRun).length})
                  </TabsTrigger>
                  <TabsTrigger value="errors" className="flex items-center gap-2">
                    <XCircle className="h-4 w-4" />
                    Errors ({selectedRun.errors?.length || 0})
                  </TabsTrigger>
                </TabsList>

                {/* Wallet Discrepancies Tab */}
                <TabsContent value="wallets" className="mt-4">
                  {selectedRun.discrepancies && selectedRun.discrepancies.length > 0 ? (
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium">Wallet Discrepancies</h4>
                        {selectedRun.discrepancies.some(d => d.type === 'balance_mismatch' || d.type === 'missing_transactions') && (
                          <Button
                            size="sm"
                            variant="default"
                            onClick={() => handleSyncAll(selectedRun.discrepancies)}
                            disabled={syncingAll}
                          >
                            {syncingAll ? (
                              <>
                                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                Syncing {syncAllProgress.current}/{syncAllProgress.total}...
                              </>
                            ) : (
                              <>
                                <RefreshCcw className="h-4 w-4 mr-2" />
                                Sync All Mismatches
                              </>
                            )}
                          </Button>
                        )}
                      </div>
                      {syncingAll && (
                        <div className="mb-2 p-2 rounded bg-muted text-xs">
                          Progress: {syncAllProgress.current}/{syncAllProgress.total} | 
                          <span className="text-green-600 ml-1">✓ {syncAllProgress.success}</span> | 
                          <span className="text-red-600 ml-1">✗ {syncAllProgress.failed}</span>
                        </div>
                      )}
                      <ScrollArea className="h-[300px] rounded-md border">
                        <div className="p-3 space-y-2">
                          {selectedRun.discrepancies.map((d, i) => (
                            <div
                              key={i}
                              className="p-3 rounded-lg bg-muted/50 border text-sm space-y-2"
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <User className="h-4 w-4 text-muted-foreground" />
                                  {d.userName ? (
                                    <span className="font-medium">{d.userName}</span>
                                  ) : (
                                    <code className="text-xs bg-muted px-2 py-0.5 rounded">
                                      {d.userId.slice(0, 8)}...
                                    </code>
                                  )}
                                </div>
                                <div className="flex items-center gap-2">
                                  {getTypeBadge(d.type)}
                                  {getDiscrepancyAction(d)}
                                </div>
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
                              {d.type === 'missing_token' && (
                                <div className="text-xs text-muted-foreground">
                                  User has a wallet but no TradeSafe token configured
                                </div>
                              )}
                              {d.type === 'token_not_found' && (
                                <div className="text-xs text-muted-foreground">
                                  Token ID: {d.tokenId}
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
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <CheckCircle2 className="h-12 w-12 mx-auto mb-3 text-green-500" />
                      <p>All wallets matched successfully!</p>
                    </div>
                  )}
                </TabsContent>

                {/* Escrow Discrepancies Tab */}
                <TabsContent value="escrows" className="mt-4">
                  {getEscrowDiscrepancies(selectedRun).length > 0 ? (
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium">Escrow Discrepancies</h4>
                        <Button
                          size="sm"
                          variant="default"
                          onClick={() => handleFixAllEscrows(getEscrowDiscrepancies(selectedRun))}
                          disabled={fixingAllEscrows || fixingEscrowId !== null}
                        >
                          {fixingAllEscrows ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin mr-2" />
                              Fixing {fixAllEscrowProgress.current}/{fixAllEscrowProgress.total}...
                            </>
                          ) : (
                            <>
                              <RefreshCcw className="h-4 w-4 mr-2" />
                              Fix All ({getEscrowDiscrepancies(selectedRun).filter(e => e.type !== 'escrow_not_found').length})
                            </>
                          )}
                        </Button>
                      </div>
                      {fixingAllEscrows && (
                        <div className="mb-3 p-2 rounded-lg bg-blue-500/10 border border-blue-500/20 text-sm">
                          <div className="flex items-center justify-between">
                            <span>
                              Progress: {fixAllEscrowProgress.current} of {fixAllEscrowProgress.total}
                            </span>
                            <span className="text-muted-foreground">
                              ✓ {fixAllEscrowProgress.success} | ✗ {fixAllEscrowProgress.failed}
                            </span>
                          </div>
                          <div className="mt-1 h-1.5 bg-muted rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-blue-500 transition-all" 
                              style={{ width: `${(fixAllEscrowProgress.current / fixAllEscrowProgress.total) * 100}%` }}
                            />
                          </div>
                        </div>
                      )}
                      <ScrollArea className="h-[300px] rounded-md border">
                        <div className="p-3 space-y-2">
                          {getEscrowDiscrepancies(selectedRun).map((e, i) => (
                            <div
                              key={i}
                              className="p-3 rounded-lg bg-muted/50 border text-sm space-y-2"
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <Receipt className="h-4 w-4 text-muted-foreground" />
                                  <span className="font-medium">
                                    {e.taskTitle || `Task ${e.taskId.slice(0, 8)}...`}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  {getEscrowTypeBadge(e.type)}
                                  {e.type !== 'escrow_not_found' && (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleFixEscrow(e)}
                                      disabled={fixingEscrowId === e.escrowId}
                                      title="Update escrow to match TradeSafe"
                                    >
                                      {fixingEscrowId === e.escrowId ? (
                                        <Loader2 className="h-3 w-3 animate-spin mr-1" />
                                      ) : (
                                        <RefreshCcw className="h-3 w-3 mr-1" />
                                      )}
                                      Fix
                                    </Button>
                                  )}
                                  <Link to={`/admin/tasks?search=${e.taskId}`}>
                                    <Button size="sm" variant="ghost" title="View task">
                                      <LinkIcon className="h-3 w-3" />
                                    </Button>
                                  </Link>
                                </div>
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                                <div className="flex items-center gap-2">
                                  <span className="text-muted-foreground">Local:</span>
                                  {getEscrowStatusBadge(e.localStatus)}
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="text-muted-foreground">TradeSafe:</span>
                                  <Badge variant="outline">{e.tradeSafeState}</Badge>
                                  <ArrowRight className="h-3 w-3 text-muted-foreground" />
                                  {getEscrowStatusBadge(e.expectedStatus)}
                                </div>
                              </div>
                              {e.amount && (
                                <div className="text-xs">
                                  <span className="text-muted-foreground">Amount:</span>{' '}
                                  {formatCurrency(e.amount)}
                                </div>
                              )}
                              <div className="text-xs text-muted-foreground">
                                Provider Ref: {e.providerRef}
                              </div>
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <CheckCircle2 className="h-12 w-12 mx-auto mb-3 text-green-500" />
                      <p>All escrows matched successfully!</p>
                    </div>
                  )}
                </TabsContent>

                {/* Amendments Tab */}
                <TabsContent value="amendments" className="mt-4">
                  {getAmendmentDiscrepancies(selectedRun).length > 0 ? (
                    <div>
                      <h4 className="font-medium mb-2">Amendment Discrepancies</h4>
                      <ScrollArea className="h-[300px] rounded-md border">
                        <div className="p-3 space-y-2">
                          {getAmendmentDiscrepancies(selectedRun).map((a, i) => (
                            <div key={i} className="p-3 rounded-lg bg-muted/50 border text-sm space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <FileText className="h-4 w-4 text-muted-foreground" />
                                  <span className="font-medium truncate">
                                    {a.taskTitle || `Task ${a.taskId.slice(0, 8)}...`}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  {a.issueType && <Badge variant="outline">{a.issueType}</Badge>}
                                  {getAmendmentTypeBadge(a.type)}
                                  <Link to={`/admin/tasks?search=${a.taskId}`}>
                                    <Button size="sm" variant="ghost" title="View task">
                                      <LinkIcon className="h-3 w-3" />
                                    </Button>
                                  </Link>
                                </div>
                              </div>

                              {a.type === 'tradesafe_id_missing' ? (
                                <div className="text-xs text-muted-foreground">
                                  <div className="mb-1">
                                    <span className="text-muted-foreground">Local status:</span>{' '}
                                    <Badge variant="outline">{a.localStatus}</Badge>
                                  </div>
                                  <div>
                                    <span className="text-muted-foreground">Decision:</span> {a.marketplaceDecision || '—'}
                                  </div>
                                </div>
                              ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                                  <div>
                                    <span className="text-muted-foreground">Local:</span>{' '}
                                    <Badge variant="outline">{a.localStatus}</Badge>
                                  </div>
                                  <div>
                                    <span className="text-muted-foreground">TradeSafe:</span>{' '}
                                    <Badge variant="outline">{a.tradeSafeState || 'N/A'}</Badge>
                                  </div>
                                </div>
                              )}

                              {a.type === 'amendment_value_mismatch' && (a.localProposedRefund != null || a.tradeSafeValue != null) && (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                                  <div>
                                    <span className="text-muted-foreground">Local value:</span>{' '}
                                    {a.localProposedRefund != null ? formatCurrency(a.localProposedRefund) : 'N/A'}
                                  </div>
                                  <div>
                                    <span className="text-muted-foreground">TradeSafe value:</span>{' '}
                                    {a.tradeSafeValue != null ? formatCurrency(a.tradeSafeValue) : 'N/A'}
                                  </div>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <CheckCircle2 className="h-12 w-12 mx-auto mb-3 text-green-500" />
                      <p>No amendment discrepancies!</p>
                    </div>
                  )}
                </TabsContent>

                {/* Errors Tab */}
                <TabsContent value="errors" className="mt-4">
                  {selectedRun.errors && selectedRun.errors.length > 0 ? (
                    <div>
                      <h4 className="font-medium mb-2 text-red-500">Errors</h4>
                      <ScrollArea className="h-[250px] rounded-md border border-red-500/20">
                        <div className="p-3 space-y-1">
                          {selectedRun.errors.map((err, i) => (
                            <p key={i} className="text-xs text-red-500">
                              {err}
                            </p>
                          ))}
                        </div>
                      </ScrollArea>
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <CheckCircle2 className="h-12 w-12 mx-auto mb-3 text-green-500" />
                      <p>No errors during reconciliation!</p>
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        )}
      </div>
    </>
  );
};

export default ReconciliationManagement;
