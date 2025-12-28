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
    switch (status) {
      case 'pending':
        return <Badge className="bg-yellow-500/20 text-yellow-500"><Clock className="h-3 w-3 mr-1" /> Pending</Badge>;
      case 'approved':
        return <Badge className="bg-green-500/20 text-green-500"><CheckCircle className="h-3 w-3 mr-1" /> Approved</Badge>;
      case 'rejected':
        return <Badge className="bg-red-500/20 text-red-500"><XCircle className="h-3 w-3 mr-1" /> Rejected</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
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
      render: (amendment: any) => (
        amendment.status === 'pending' && (
          <Button size="sm" onClick={() => setSelectedAmendment(amendment)}>
            Review
          </Button>
        )
      ),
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
              <Button variant="outline" onClick={() => setSelectedAmendment(null)}>Cancel</Button>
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
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default AmendmentsManagement;
