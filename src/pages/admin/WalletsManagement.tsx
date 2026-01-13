import { useState } from 'react';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import { useAdminWallets, useWalletLedger, useAdjustWalletBalance } from '@/hooks/useAdminFinance';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { RefreshCw, Eye, PlusCircle, MinusCircle, RefreshCcw, History, CloudDownload, KeyRound, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { ScrollArea } from '@/components/ui/scroll-area';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';

const WalletsManagement = () => {
  const [selectedWallet, setSelectedWallet] = useState<any>(null);
  const [adjustModal, setAdjustModal] = useState<any>(null);
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustReason, setAdjustReason] = useState('');
  const [syncingUserId, setSyncingUserId] = useState<string | null>(null);
  const [syncingHistoryUserId, setSyncingHistoryUserId] = useState<string | null>(null);
  const [bulkSyncing, setBulkSyncing] = useState(false);
  const [bulkSyncResults, setBulkSyncResults] = useState<any>(null);
  const [creatingTokenUserId, setCreatingTokenUserId] = useState<string | null>(null);

  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: wallets, isLoading, refetch } = useAdminWallets();
  const { data: ledger } = useWalletLedger(selectedWallet?.id);
  const adjustBalance = useAdjustWalletBalance();

  const getInvokeErrorMessage = (err: any, fallback: string) => {
    const status = err?.context?.response?.status || err?.context?.status;
    const body = err?.context?.body;

    const isEmptyObject =
      body && typeof body === 'object' && !Array.isArray(body) && Object.keys(body).length === 0;

    let detail = '';
    if (typeof body === 'string') {
      try {
        const parsed = JSON.parse(body);
        detail = parsed?.error || parsed?.message || body;
      } catch {
        detail = body;
      }
    } else if (body && typeof body === 'object' && !isEmptyObject) {
      detail = body.error || body.message || JSON.stringify(body);
    }

    // Avoid showing "{}" as the message
    const cleanedDetail = detail && detail !== '{}' && detail !== '[]' ? detail : '';
    const msg = cleanedDetail || err?.message || fallback;
    return status ? `${msg} (HTTP ${status})` : msg;
  };

  const handleSync = async (userId: string) => {
    setSyncingUserId(userId);
    try {
      const { data, error } = await supabase.functions.invoke('sync-wallet-balance', {
        body: { userId }
      });

      // Check data first - even on error, the body may contain the real message
      if (data && !data.success) {
        toast({
          title: "Balance Sync Failed",
          description: data.error || data.message || "Unknown error occurred",
          variant: "destructive",
          duration: 12000,
        });
        return;
      }

      if (error) {
        throw error;
      }

      if (data?.success) {
        const diff = data.difference;
        const diffText = diff !== 0 
          ? ` (${diff > 0 ? '+' : ''}R${diff.toLocaleString()})` 
          : '';
        toast({
          title: "Wallet Synced",
          description: `${data.message}${diffText}`,
        });
        
        // Immediately update the cache with new balance and held_balance
        queryClient.setQueryData(['admin-wallets', undefined], (oldData: any[] | undefined) => {
          if (!oldData) return oldData;
          return oldData.map(w => 
            w.user_id === userId 
              ? { 
                  ...w, 
                  balance: data.newBalance, 
                  held_balance: data.newHeldBalance ?? w.held_balance,
                  updated_at: new Date().toISOString() 
                }
              : w
          );
        });
        
        // Update selectedWallet if it's the one being synced
        if (selectedWallet?.user_id === userId) {
          setSelectedWallet((prev: any) => prev ? { 
            ...prev, 
            balance: data.newBalance,
            held_balance: data.newHeldBalance ?? prev.held_balance
          } : prev);
        }
      }
    } catch (err: any) {
      const errorMsg = getInvokeErrorMessage(err, 'Failed to sync wallet');
      toast({
        title: "Balance Sync Error",
        description: errorMsg,
        variant: "destructive",
        duration: 12000,
      });
    } finally {
      setSyncingUserId(null);
    }
  };

  const handleSyncHistory = async (userId: string) => {
    setSyncingHistoryUserId(userId);
    try {
      const { data, error } = await supabase.functions.invoke('sync-wallet-history', {
        body: { userId }
      });

      // Check data first - even on error, the body may contain the real message
      if (data && !data.success) {
        toast({
          title: "History Sync Failed",
          description: data.error || data.message || "Unknown error occurred",
          variant: "destructive",
          duration: 12000,
        });
        return;
      }

      if (error) {
        throw error;
      }

      if (data?.success) {
        toast({
          title: "History Synced",
          description: data.message,
        });
        
        // Update cache with new balance if provided
        if (data.newBalance !== undefined) {
          queryClient.setQueryData(['admin-wallets', undefined], (oldData: any[] | undefined) => {
            if (!oldData) return oldData;
            return oldData.map(w => 
              w.user_id === userId 
                ? { ...w, balance: data.newBalance, updated_at: new Date().toISOString() }
                : w
            );
          });
          
          if (selectedWallet?.user_id === userId) {
            setSelectedWallet((prev: any) => prev ? { ...prev, balance: data.newBalance } : prev);
          }
        }
        
        // Refresh ledger to show new entries
        queryClient.invalidateQueries({ queryKey: ['wallet-ledger', selectedWallet?.id] });
      }
    } catch (err: any) {
      const errorMsg = getInvokeErrorMessage(err, 'Failed to sync history');
      toast({
        title: "History Sync Error",
        description: errorMsg,
        variant: "destructive",
        duration: 12000,
      });
    } finally {
      setSyncingHistoryUserId(null);
    }
  };

  const handleBulkSync = async () => {
    setBulkSyncing(true);
    setBulkSyncResults(null);
    try {
      const { data, error } = await supabase.functions.invoke('bulk-sync-wallets', {
        body: { syncBalance: true, syncHistory: true }
      });

      // Check data first - even on error, the body may contain the real message
      if (data && !data.success) {
        toast({
          title: "Bulk Sync Failed",
          description: data.error || data.message || "Unknown error occurred",
          variant: "destructive",
          duration: 12000,
        });
        if (data.results) {
          setBulkSyncResults(data);
        }
        return;
      }

      if (error) {
        throw error;
      }

      if (data?.success) {
        toast({
          title: "Bulk Sync Complete",
          description: data.message,
        });
        setBulkSyncResults(data);
        
        // Refresh all wallet data
        queryClient.invalidateQueries({ queryKey: ['admin-wallets'] });
      }
    } catch (err: any) {
      const errorMsg = getInvokeErrorMessage(err, 'Failed to sync wallets');
      toast({
        title: "Bulk Sync Error",
        description: errorMsg,
        variant: "destructive",
        duration: 12000,
      });
    } finally {
      setBulkSyncing(false);
    }
  };

  const handleCreateToken = async (userId: string) => {
    setCreatingTokenUserId(userId);
    try {
      const { data, error } = await supabase.functions.invoke('admin-create-tradesafe-token', {
        body: { userId }
      });

      if (data && !data.success) {
        toast({
          title: "Token Creation Failed",
          description: data.error || data.message || "Unknown error occurred",
          variant: "destructive",
        });
        return;
      }

      if (error) {
        throw error;
      }

      if (data?.success) {
        toast({
          title: "Token Created",
          description: data.message || "TradeSafe token created successfully",
        });
        
        // Update cache with new token
        queryClient.setQueryData(['admin-wallets', undefined], (oldData: any[] | undefined) => {
          if (!oldData) return oldData;
          return oldData.map(w => 
            w.user_id === userId 
              ? { ...w, tradesafe_token_id: data.tokenId }
              : w
          );
        });
      }
    } catch (err: any) {
      const errorMsg = getInvokeErrorMessage(err, 'Failed to create token');
      toast({
        title: "Token Creation Error",
        description: errorMsg,
        variant: "destructive",
      });
    } finally {
      setCreatingTokenUserId(null);
    }
  };

  const handleAdjust = () => {
    if (adjustModal && adjustAmount && adjustReason) {
      adjustBalance.mutate({
        userId: adjustModal.user_id,
        amount: Number(adjustAmount),
        reason: adjustReason,
      }, {
        onSuccess: () => {
          setAdjustModal(null);
          setAdjustAmount('');
          setAdjustReason('');
        }
      });
    }
  };

  const columns = [
    {
      key: 'user',
      header: 'User',
      render: (wallet: any) => (
        <div className="flex items-center gap-3">
          <Avatar className="h-8 w-8">
            <AvatarImage src={wallet.profile?.avatar_url} />
            <AvatarFallback>
              {wallet.profile?.first_name?.[0]}{wallet.profile?.last_name?.[0]}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="font-medium">
              {wallet.profile?.first_name} {wallet.profile?.last_name}
            </p>
            <p className="text-xs text-muted-foreground font-mono">
              {wallet.user_id.slice(0, 8)}...
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'balance',
      header: 'Available Balance',
      render: (wallet: any) => (
        <span className="font-bold text-lg">
          R{wallet.balance?.toLocaleString()}
        </span>
      ),
    },
    {
      key: 'held_balance',
      header: 'Held Balance',
      render: (wallet: any) => (
        <span className="font-medium text-lg text-muted-foreground">
          R{(wallet.held_balance ?? 0).toLocaleString()}
        </span>
      ),
    },
    {
      key: 'currency',
      header: 'Currency',
      render: (wallet: any) => (
        <Badge variant="outline">{wallet.currency}</Badge>
      ),
    },
    {
      key: 'token_status',
      header: 'Token',
      render: (wallet: any) => (
        wallet.tradesafe_token_id ? (
          <Badge variant="default" className="bg-green-600 hover:bg-green-600">
            <KeyRound className="h-3 w-3 mr-1" />
            Active
          </Badge>
        ) : (
          <Badge variant="secondary" className="bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400">
            No Token
          </Badge>
        )
      ),
    },
    {
      key: 'updated_at',
      header: 'Last Updated',
      render: (wallet: any) => (
        <span className="text-sm text-muted-foreground">
          {format(new Date(wallet.updated_at), 'dd MMM yyyy HH:mm')}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (wallet: any) => (
        <div className="flex gap-2">
          <Button size="sm" variant="ghost" onClick={() => setSelectedWallet(wallet)}>
            <Eye className="h-4 w-4" />
          </Button>
          
          {wallet.tradesafe_token_id ? (
            // User HAS token - show sync buttons
            <>
              <Button 
                size="sm" 
                variant="outline" 
                onClick={() => handleSync(wallet.user_id)}
                disabled={syncingUserId === wallet.user_id}
                title="Sync Balance with TradeSafe"
              >
                {syncingUserId === wallet.user_id ? (
                  <RefreshCcw className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCcw className="h-4 w-4" />
                )}
              </Button>
              <Button 
                size="sm" 
                variant="outline" 
                onClick={() => handleSyncHistory(wallet.user_id)}
                disabled={syncingHistoryUserId === wallet.user_id}
                title="Sync Transaction History"
              >
                {syncingHistoryUserId === wallet.user_id ? (
                  <History className="h-4 w-4 animate-spin" />
                ) : (
                  <History className="h-4 w-4" />
                )}
              </Button>
            </>
          ) : (
            // User has NO token - show create token button (icon only, like sync buttons)
            <Button 
              size="sm" 
              variant="outline"
              onClick={() => handleCreateToken(wallet.user_id)}
              disabled={creatingTokenUserId === wallet.user_id}
              title="Create TradeSafe Token"
            >
              {creatingTokenUserId === wallet.user_id ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <KeyRound className="h-4 w-4" />
              )}
            </Button>
          )}
        </div>
      ),
    },
  ];

  const totalBalance = wallets?.reduce((sum, w) => sum + w.balance, 0) || 0;

  return (
    <div className="space-y-6">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Wallets Overview</h1>
            <p className="text-muted-foreground">
              Total platform balance: R{totalBalance.toLocaleString()}
            </p>
          </div>
          <div className="flex gap-2">
            <Button 
              variant="default" 
              onClick={handleBulkSync}
              disabled={bulkSyncing}
            >
              {bulkSyncing ? (
                <CloudDownload className="h-4 w-4 mr-2 animate-pulse" />
              ) : (
                <CloudDownload className="h-4 w-4 mr-2" />
              )}
              {bulkSyncing ? 'Syncing All...' : 'Sync All Wallets'}
            </Button>
            <Button variant="outline" onClick={() => refetch()}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>
        </div>

        {/* Bulk Sync Results */}
        {bulkSyncResults && (
          <div className="bg-muted p-4 rounded-lg border">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-semibold">Bulk Sync Results</h3>
              <Button variant="ghost" size="sm" onClick={() => setBulkSyncResults(null)}>
                ✕
              </Button>
            </div>
            <div className="grid grid-cols-4 gap-4 text-sm mb-4">
              <div>
                <p className="text-muted-foreground">Total Wallets</p>
                <p className="text-2xl font-bold">{bulkSyncResults.summary?.total || 0}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Successful</p>
                <p className="text-2xl font-bold text-green-600">{bulkSyncResults.summary?.success || 0}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Failed</p>
                <p className="text-2xl font-bold text-red-600">{bulkSyncResults.summary?.failed || 0}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Transactions Imported</p>
                <p className="text-2xl font-bold">{bulkSyncResults.summary?.transactionsImported || 0}</p>
              </div>
            </div>
            
            {/* Show failed wallets with error details */}
            {bulkSyncResults.results?.filter((r: any) => r.error).length > 0 && (
              <div className="border-t pt-3 mt-3">
                <p className="text-sm font-medium text-destructive mb-2">Failed Wallets:</p>
                <ScrollArea className="max-h-[200px]">
                  <div className="space-y-2">
                    {bulkSyncResults.results
                      .filter((r: any) => r.error)
                      .map((result: any) => (
                        <div key={result.userId} className="bg-destructive/10 border border-destructive/20 rounded p-2 text-sm">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{result.userName || result.userId?.slice(0, 8)}</span>
                            <Badge variant="destructive" className="text-xs">Failed</Badge>
                          </div>
                          <p className="text-destructive text-xs mt-1">{result.error}</p>
                        </div>
                      ))}
                  </div>
                </ScrollArea>
              </div>
            )}
          </div>
        )}


        <AdminDataTable
          columns={columns}
          data={wallets || []}
          isLoading={isLoading}
          searchPlaceholder="Search wallets..."
          searchKeys={['user_id', 'profile'] as any}
        />

        {/* Ledger View Modal */}
        <Dialog open={!!selectedWallet} onOpenChange={() => setSelectedWallet(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                Wallet Transactions - {selectedWallet?.profile?.first_name} {selectedWallet?.profile?.last_name}
              </DialogTitle>
            </DialogHeader>
            <div className="py-4">
              <div className="bg-muted p-4 rounded-lg mb-4 flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Current Balance</p>
                  <p className="text-3xl font-bold">R{selectedWallet?.balance?.toLocaleString()}</p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => selectedWallet && handleSync(selectedWallet.user_id)}
                    disabled={syncingUserId === selectedWallet?.user_id}
                  >
                    {syncingUserId === selectedWallet?.user_id ? (
                      <RefreshCcw className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <RefreshCcw className="h-4 w-4 mr-2" />
                    )}
                    Sync Balance
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => selectedWallet && handleSyncHistory(selectedWallet.user_id)}
                    disabled={syncingHistoryUserId === selectedWallet?.user_id}
                  >
                    {syncingHistoryUserId === selectedWallet?.user_id ? (
                      <History className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <History className="h-4 w-4 mr-2" />
                    )}
                    Sync History
                  </Button>
                </div>
              </div>
              <ScrollArea className="h-[400px]">
                <div className="space-y-2">
                  {ledger?.map((entry: any) => (
                    <div key={entry.id} className="flex items-center justify-between p-3 bg-card border rounded-lg">
                      <div className="flex items-center gap-3">
                        {entry.amount > 0 ? (
                          <PlusCircle className="h-5 w-5 text-green-500" />
                        ) : (
                          <MinusCircle className="h-5 w-5 text-red-500" />
                        )}
                        <div>
                          <Badge variant="outline">{entry.type}</Badge>
                          <p className="text-xs text-muted-foreground mt-1">
                            {format(new Date(entry.created_at), 'dd MMM yyyy HH:mm')}
                          </p>
                        </div>
                      </div>
                      <span className={`font-bold ${entry.amount > 0 ? 'text-green-500' : 'text-red-500'}`}>
                        {entry.amount > 0 ? '+' : ''}R{entry.amount?.toLocaleString()}
                      </span>
                    </div>
                  ))}
                  {(!ledger || ledger.length === 0) && (
                    <p className="text-center text-muted-foreground py-8">No transactions found</p>
                  )}
                </div>
              </ScrollArea>
            </div>
          </DialogContent>
        </Dialog>

        {/* Adjust Balance Modal */}
        <Dialog open={!!adjustModal} onOpenChange={() => setAdjustModal(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Adjust Wallet Balance</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div>
                <Label>User</Label>
                <p className="text-sm font-medium">
                  {adjustModal?.profile?.first_name} {adjustModal?.profile?.last_name}
                </p>
              </div>
              <div>
                <Label>Current Balance</Label>
                <p className="text-lg font-bold">R{adjustModal?.balance?.toLocaleString()}</p>
              </div>
              <div>
                <Label>Adjustment Amount (use negative for deduction)</Label>
                <Input
                  type="number"
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(e.target.value)}
                  placeholder="e.g., 100 or -50"
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Reason (required)</Label>
                <Textarea
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder="Reason for this adjustment..."
                  className="mt-1"
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setAdjustModal(null)}>Cancel</Button>
              <Button 
                onClick={handleAdjust} 
                disabled={!adjustAmount || !adjustReason || adjustBalance.isPending}
              >
                Apply Adjustment
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default WalletsManagement;
