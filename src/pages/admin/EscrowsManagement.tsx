import { useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import { useAdminEscrows, useUpdateEscrowStatus } from '@/hooks/useAdminFinance';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { RefreshCw, Eye, ExternalLink } from 'lucide-react';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';

const ESCROW_STATUSES = [
  { value: 'pending_deposit', label: 'Pending Deposit' },
  { value: 'escrow_funded', label: 'Escrow Funded' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'releasable', label: 'Releasable' },
  { value: 'released', label: 'Released' },
  { value: 'refunded', label: 'Refunded' },
  { value: 'disputed', label: 'Disputed' },
  { value: 'failed', label: 'Failed' },
];

const EscrowsManagement = () => {
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedEscrow, setSelectedEscrow] = useState<any>(null);
  const [newStatus, setNewStatus] = useState<string>('');

  const { data: escrows, isLoading, refetch } = useAdminEscrows(statusFilter);
  const updateStatus = useUpdateEscrowStatus();

  const handleStatusUpdate = () => {
    if (selectedEscrow && newStatus && newStatus !== selectedEscrow.status) {
      updateStatus.mutate({ 
        escrowId: selectedEscrow.id, 
        status: newStatus,
        previousStatus: selectedEscrow.status,
      }, {
        onSuccess: () => {
          setSelectedEscrow(null);
          setNewStatus('');
        }
      });
    }
  };

  const openDetailsDialog = (escrow: any) => {
    setSelectedEscrow(escrow);
    setNewStatus(escrow.status);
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
      key: 'task',
      header: 'Task',
      render: (escrow: any) => (
        <div className="max-w-[200px]">
          {escrow.task ? (
            <Link 
              to={`/task/${escrow.ref_id}`}
              className="text-sm font-medium hover:underline text-primary truncate block"
            >
              {escrow.task.title}
            </Link>
          ) : (
            <span className="text-muted-foreground text-sm">—</span>
          )}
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
      key: 'parties',
      header: 'Parties',
      render: (escrow: any) => (
        <div className="text-xs space-y-1">
          <p><span className="text-muted-foreground">Payer:</span> {escrow.payer_profile?.first_name || 'Unknown'}</p>
          <p><span className="text-muted-foreground">Payee:</span> {escrow.payee_profile?.first_name || 'Unknown'}</p>
        </div>
      ),
    },
    {
      key: 'fee',
      header: 'Fee',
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
        <Button 
          size="sm" 
          variant="outline"
          onClick={() => openDetailsDialog(escrow)}
        >
          <Eye className="h-4 w-4 mr-1" /> View
        </Button>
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
                {ESCROW_STATUSES.map(s => (
                  <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                ))}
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

        {/* Escrow Details Dialog */}
        <Dialog open={!!selectedEscrow} onOpenChange={(open) => {
          if (!open) {
            setSelectedEscrow(null);
            setNewStatus('');
          }
        }}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Escrow Details</DialogTitle>
            </DialogHeader>
            
            {selectedEscrow && (
              <div className="space-y-4">
                {/* Task Link */}
                {selectedEscrow.task && (
                  <div className="p-3 bg-muted/50 rounded-lg">
                    <p className="text-sm text-muted-foreground mb-1">Task</p>
                    <Link 
                      to={`/task/${selectedEscrow.ref_id}`}
                      className="font-medium text-primary hover:underline flex items-center gap-1"
                    >
                      {selectedEscrow.task.title}
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                )}

                {/* Details Grid */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Amount</p>
                    <p className="font-bold text-xl">R{selectedEscrow.amount?.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Platform Fee</p>
                    <p className="font-medium">
                      {selectedEscrow.platform_fee_percent ? `${selectedEscrow.platform_fee_percent}%` : '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Payer</p>
                    <p className="font-medium">
                      {selectedEscrow.payer_profile?.first_name} {selectedEscrow.payer_profile?.last_name}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Payee</p>
                    <p className="font-medium">
                      {selectedEscrow.payee_profile?.first_name} {selectedEscrow.payee_profile?.last_name}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Reference</p>
                    <p className="font-mono text-xs">{selectedEscrow.ref_id}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">TradeSafe Ref</p>
                    <p className="font-mono text-xs">{selectedEscrow.provider_ref || '—'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Created</p>
                    <p className="text-sm">{format(new Date(selectedEscrow.created_at), 'dd MMM yyyy HH:mm')}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Updated</p>
                    <p className="text-sm">{format(new Date(selectedEscrow.updated_at), 'dd MMM yyyy HH:mm')}</p>
                  </div>
                </div>

                {/* Status Change */}
                <div className="border-t pt-4">
                  <p className="text-sm font-medium mb-2">Change Status</p>
                  <Select value={newStatus} onValueChange={setNewStatus}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ESCROW_STATUSES.map(s => (
                        <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            <DialogFooter>
              <Button variant="outline" onClick={() => {
                setSelectedEscrow(null);
                setNewStatus('');
              }}>
                Cancel
              </Button>
              <Button 
                onClick={handleStatusUpdate}
                disabled={updateStatus.isPending || !newStatus || newStatus === selectedEscrow?.status}
              >
                {updateStatus.isPending ? 'Saving...' : 'Save Changes'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default EscrowsManagement;