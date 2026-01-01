import { useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import { useAdminAmendments, useResolveAmendment } from '@/hooks/useAdminTasks';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RefreshCw, Clock, CheckCircle, XCircle } from 'lucide-react';
import { format } from 'date-fns';

const AmendmentsManagement = () => {
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedAmendment, setSelectedAmendment] = useState<any>(null);
  const [response, setResponse] = useState('');

  const { data: amendments, isLoading, refetch } = useAdminAmendments(statusFilter);
  const resolveAmendment = useResolveAmendment();

  const handleResolve = (status: 'approved' | 'rejected') => {
    if (selectedAmendment) {
      resolveAmendment.mutate({
        amendmentId: selectedAmendment.id,
        status,
        response,
      }, {
        onSuccess: () => {
          setSelectedAmendment(null);
          setResponse('');
        }
      });
    }
  };

  const getStatusBadge = (status: string) => {
    const normalizedStatus = status?.toLowerCase();
    if (normalizedStatus === 'pending' || normalizedStatus === 'amendment_requested') {
      return <Badge className="bg-amber-500/20 text-amber-600 border-amber-500/30">Pending</Badge>;
    }
    if (normalizedStatus === 'approved' || normalizedStatus === 'amendment_approved') {
      return <Badge className="bg-emerald-500/20 text-emerald-600 border-emerald-500/30">Approved</Badge>;
    }
    if (normalizedStatus === 'rejected' || normalizedStatus === 'amendment_rejected') {
      return <Badge className="bg-rose-500/20 text-rose-600 border-rose-500/30">Rejected</Badge>;
    }
    return <Badge variant="outline">{status}</Badge>;
  };

  const formatCategory = (category: string) => {
    return category
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  };

  const columns = [
    {
      key: 'task',
      header: 'Task',
      render: (amendment: any) => (
        <p className="text-sm font-medium max-w-xs truncate">
          {amendment.task?.title || 'Unknown Task'}
        </p>
      ),
    },
    {
      key: 'reason_category',
      header: 'Category',
      render: (amendment: any) => (
        <Badge variant="outline">{formatCategory(amendment.reason_category)}</Badge>
      ),
    },
    {
      key: 'reason_details',
      header: 'Details',
      render: (amendment: any) => (
        <p className="text-sm text-muted-foreground max-w-xs truncate">
          {amendment.reason_details}
        </p>
      ),
    },
    {
      key: 'proposed_refund',
      header: 'Proposed Refund',
      render: (amendment: any) => (
        amendment.proposed_refund ? (
          <span className="font-medium text-orange-500">R{amendment.proposed_refund}</span>
        ) : <span className="text-muted-foreground">—</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (amendment: any) => getStatusBadge(amendment.status),
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (amendment: any) => (
        <span className="text-sm text-muted-foreground">
          {format(new Date(amendment.created_at), 'dd MMM yyyy')}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (amendment: any) => {
        const isPending = amendment.status === 'pending' || amendment.status === 'amendment_requested';
        return isPending ? (
          <Button size="sm" onClick={() => setSelectedAmendment(amendment)}>
            Review
          </Button>
        ) : (
          <Button size="sm" variant="outline" onClick={() => setSelectedAmendment(amendment)}>
            View
          </Button>
        );
      },
    },
  ];

  const pendingCount = amendments?.filter(a => a.status === 'pending').length || 0;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Amendments Review</h1>
            <p className="text-muted-foreground">
              {pendingCount > 0 ? `${pendingCount} pending amendment(s)` : 'No pending amendments'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Amendments</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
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
          data={amendments || []}
          isLoading={isLoading}
          searchPlaceholder="Search amendments..."
          searchKeys={['reason_details', 'reason_category'] as any}
        />

        <Dialog open={!!selectedAmendment} onOpenChange={() => setSelectedAmendment(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Review Amendment</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div>
                <Label>Task</Label>
                <p className="text-sm font-medium">{selectedAmendment?.task?.title}</p>
              </div>
              <div>
                <Label>Reason Category</Label>
                <Badge variant="outline" className="mt-1">{selectedAmendment?.reason_category}</Badge>
              </div>
              <div>
                <Label>Details</Label>
                <p className="text-sm text-muted-foreground mt-1">{selectedAmendment?.reason_details}</p>
              </div>
              {selectedAmendment?.proposed_changes && (
                <div>
                  <Label>Proposed Changes</Label>
                  <p className="text-sm text-muted-foreground mt-1">{selectedAmendment.proposed_changes}</p>
                </div>
              )}
              {selectedAmendment?.proposed_refund && (
                <div>
                  <Label>Proposed Refund</Label>
                  <p className="text-lg font-bold text-orange-500 mt-1">R{selectedAmendment.proposed_refund}</p>
                </div>
              )}
              <div>
                <Label>Response (Optional)</Label>
                <Textarea
                  value={response}
                  onChange={(e) => setResponse(e.target.value)}
                  placeholder="Add any notes about this decision..."
                  className="mt-1"
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => setSelectedAmendment(null)}>
                {selectedAmendment?.status === 'pending' || selectedAmendment?.status === 'amendment_requested' ? 'Cancel' : 'Close'}
              </Button>
              {(selectedAmendment?.status === 'pending' || selectedAmendment?.status === 'amendment_requested') && (
                <>
                  <Button 
                    variant="destructive" 
                    onClick={() => handleResolve('rejected')}
                    disabled={resolveAmendment.isPending}
                  >
                    Reject
                  </Button>
                  <Button 
                    onClick={() => handleResolve('approved')}
                    disabled={resolveAmendment.isPending}
                  >
                    Approve
                  </Button>
                </>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default AmendmentsManagement;
