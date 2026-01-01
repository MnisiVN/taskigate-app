import { useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import { useAdminEscrows, useUpdateEscrowStatus } from '@/hooks/useAdminFinance';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { RefreshCw, DollarSign, ArrowRightLeft, AlertTriangle } from 'lucide-react';
import { format } from 'date-fns';

const EscrowsManagement = () => {
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedEscrow, setSelectedEscrow] = useState<any>(null);
  const [actionType, setActionType] = useState<'released' | 'refunded' | null>(null);

  const { data: escrows, isLoading, refetch } = useAdminEscrows(statusFilter);
  const updateStatus = useUpdateEscrowStatus();

  const handleAction = () => {
    if (selectedEscrow && actionType) {
      updateStatus.mutate({ escrowId: selectedEscrow.id, status: actionType }, {
        onSuccess: () => {
          setSelectedEscrow(null);
          setActionType(null);
        }
      });
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, string> = {
      pending_deposit: 'bg-yellow-500/20 text-yellow-500',
      escrow_funded: 'bg-blue-500/20 text-blue-500',
      in_progress: 'bg-purple-500/20 text-purple-500',
      releasable: 'bg-cyan-500/20 text-cyan-500',
      released: 'bg-green-500/20 text-green-500',
      refunded: 'bg-orange-500/20 text-orange-500',
      disputed: 'bg-red-500/20 text-red-500',
      failed: 'bg-red-500/20 text-red-500',
    };
    return <Badge className={variants[status] || 'bg-muted'}>{status.replace(/_/g, ' ')}</Badge>;
  };

  const columns = [
    {
      key: 'ref',
      header: 'Reference',
      render: (escrow: any) => (
        <div>
          <Badge variant="outline">{escrow.ref_type}</Badge>
          <p className="text-xs text-muted-foreground mt-1 font-mono">
            {escrow.ref_id.slice(0, 8)}...
          </p>
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (escrow: any) => (
        <span className="font-bold text-lg">R{escrow.amount?.toLocaleString()}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (escrow: any) => getStatusBadge(escrow.status),
    },
    {
      key: 'provider_ref',
      header: 'TradeSafe Ref',
      render: (escrow: any) => (
        <span className="text-xs font-mono text-muted-foreground">
          {escrow.provider_ref?.slice(0, 12) || '—'}...
        </span>
      ),
    },
    {
      key: 'fee',
      header: 'Platform Fee',
      render: (escrow: any) => (
        <span className="text-sm">
          {escrow.platform_fee_percent ? `${escrow.platform_fee_percent}%` : '—'}
        </span>
      ),
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (escrow: any) => (
        <span className="text-sm text-muted-foreground">
          {format(new Date(escrow.created_at), 'dd MMM yyyy')}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (escrow: any) => (
        ['escrow_funded', 'in_progress', 'releasable'].includes(escrow.status) && (
          <div className="flex gap-2">
            <Button 
              size="sm" 
              variant="outline" 
              className="text-green-600"
              onClick={() => {
                setSelectedEscrow(escrow);
                setActionType('released');
              }}
            >
              <DollarSign className="h-4 w-4 mr-1" /> Release
            </Button>
            <Button 
              size="sm" 
              variant="outline"
              className="text-orange-600"
              onClick={() => {
                setSelectedEscrow(escrow);
                setActionType('refunded');
              }}
            >
              <ArrowRightLeft className="h-4 w-4 mr-1" /> Refund
            </Button>
          </div>
        )
      ),
    },
  ];

  const pendingAmount = escrows
    ?.filter(e => ['escrow_funded', 'in_progress', 'releasable'].includes(e.status))
    .reduce((sum, e) => sum + e.amount, 0) || 0;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Escrows Management</h1>
            <p className="text-muted-foreground">
              R{pendingAmount.toLocaleString()} currently held in escrow
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="pending_deposit">Pending Deposit</SelectItem>
                <SelectItem value="escrow_funded">Escrow Funded</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="releasable">Releasable</SelectItem>
                <SelectItem value="released">Released</SelectItem>
                <SelectItem value="refunded">Refunded</SelectItem>
                <SelectItem value="disputed">Disputed</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={() => refetch()}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>
        </div>

        <AdminDataTable
          columns={columns}
          data={escrows || []}
          isLoading={isLoading}
          searchPlaceholder="Search escrows..."
          searchKeys={['ref_id', 'provider_ref', 'status'] as any}
        />

        <Dialog open={!!selectedEscrow && !!actionType} onOpenChange={() => {
          setSelectedEscrow(null);
          setActionType(null);
        }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-orange-500" />
                Confirm {actionType === 'released' ? 'Release' : 'Refund'}
              </DialogTitle>
              <DialogDescription>
                This action will {actionType === 'released' ? 'release funds to the tasker' : 'refund the client'}.
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <div className="bg-muted p-4 rounded-lg space-y-2">
                <p><strong>Amount:</strong> R{selectedEscrow?.amount?.toLocaleString()}</p>
                <p><strong>Current Status:</strong> {selectedEscrow?.status}</p>
                <p><strong>Reference:</strong> {selectedEscrow?.ref_id}</p>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => {
                setSelectedEscrow(null);
                setActionType(null);
              }}>
                Cancel
              </Button>
              <Button 
                onClick={handleAction}
                disabled={updateStatus.isPending}
                className={actionType === 'released' ? 'bg-green-600' : 'bg-orange-600'}
              >
                {actionType === 'released' ? 'Release Funds' : 'Process Refund'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default EscrowsManagement;
