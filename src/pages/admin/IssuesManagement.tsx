import { useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import { useAdminAmendments, useResolveAmendment } from '@/hooks/useAdminTasks';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { RefreshCw, AlertTriangle } from 'lucide-react';
import { format } from 'date-fns';
import { getIssueTypeConfig, ISSUE_TYPE_CONFIG, IssueType } from '@/lib/issueTypes';

const IssuesManagement = () => {
  const [statusFilter, setStatusFilter] = useState('all');
  const [issueTypeFilter, setIssueTypeFilter] = useState('all');
  const [selectedIssue, setSelectedIssue] = useState<any>(null);

  const { data: issues, isLoading, refetch } = useAdminAmendments(statusFilter);
  const resolveAmendment = useResolveAmendment();

  // Filter by issue type if needed
  const filteredIssues = issues?.filter(issue => {
    if (issueTypeFilter === 'all') return true;
    const config = getIssueTypeConfig(issue);
    return config.value === issueTypeFilter;
  }) || [];

  const getStatusBadge = (status: string) => {
    const normalizedStatus = status?.toLowerCase();
    if (normalizedStatus === 'pending' || normalizedStatus === 'issue_raised') {
      return <Badge className="bg-amber-500/20 text-amber-600 border-amber-500/30">Pending</Badge>;
    }
    if (normalizedStatus === 'approved' || normalizedStatus === 'resolved' || normalizedStatus === 'amendment_approved') {
      return <Badge className="bg-emerald-500/20 text-emerald-600 border-emerald-500/30">Approved</Badge>;
    }
    if (normalizedStatus === 'rejected' || normalizedStatus === 'declined') {
      return <Badge className="bg-rose-500/20 text-rose-600 border-rose-500/30">Declined</Badge>;
    }
    if (normalizedStatus === 'escalated') {
      return <Badge className="bg-purple-500/20 text-purple-600 border-purple-500/30">Escalated</Badge>;
    }
    return <Badge variant="outline">{status?.charAt(0).toUpperCase() + status?.slice(1)}</Badge>;
  };

  const getIssueTypeBadge = (issue: any) => {
    const config = getIssueTypeConfig(issue);
    const Icon = config.icon;
    return (
      <Badge className={`${config.bgClass} ${config.colorClass} border ${config.borderClass}`}>
        <Icon className="h-3 w-3 mr-1" />
        {config.shortLabel}
      </Badge>
    );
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
      render: (issue: any) => (
        <p className="text-sm font-medium max-w-xs truncate">
          {issue.task?.title || 'Unknown Task'}
        </p>
      ),
    },
    {
      key: 'issue_type',
      header: 'Issue Type',
      render: (issue: any) => getIssueTypeBadge(issue),
    },
    {
      key: 'reason_category',
      header: 'Reason',
      render: (issue: any) => (
        <Badge variant="outline">{formatCategory(issue.reason_category)}</Badge>
      ),
    },
    {
      key: 'reason_details',
      header: 'Details',
      render: (issue: any) => (
        <p className="text-sm text-muted-foreground max-w-xs truncate">
          {issue.reason_details}
        </p>
      ),
    },
    {
      key: 'proposed_refund',
      header: 'Proposed Refund',
      render: (issue: any) => (
        issue.proposed_refund ? (
          <span className="font-medium text-orange-500">R{issue.proposed_refund}</span>
        ) : <span className="text-muted-foreground">—</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (issue: any) => getStatusBadge(issue.status),
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (issue: any) => (
        <span className="text-sm text-muted-foreground">
          {format(new Date(issue.created_at), 'dd MMM yyyy')}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (issue: any) => (
        <Button size="sm" variant="outline" onClick={() => setSelectedIssue(issue)}>
          View
        </Button>
      ),
    },
  ];

  const pendingCount = filteredIssues.filter(a => a.status === 'pending').length;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-500/10">
              <AlertTriangle className="h-6 w-6 text-amber-500" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">Issues Management</h1>
              <p className="text-muted-foreground">
                {pendingCount > 0 ? `${pendingCount} pending issue(s)` : 'No pending issues'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Select value={issueTypeFilter} onValueChange={setIssueTypeFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {Object.values(ISSUE_TYPE_CONFIG).map((config) => (
                  <SelectItem key={config.value} value={config.value}>
                    {config.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="approved">Resolved</SelectItem>
                <SelectItem value="rejected">Declined</SelectItem>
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
          data={filteredIssues}
          isLoading={isLoading}
          searchPlaceholder="Search issues..."
          searchKeys={['reason_details', 'reason_category'] as any}
        />

        <Dialog open={!!selectedIssue} onOpenChange={() => setSelectedIssue(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                Issue Details
                {selectedIssue && getIssueTypeBadge(selectedIssue)}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div>
                <Label>Status</Label>
                <div className="mt-1">{getStatusBadge(selectedIssue?.status)}</div>
              </div>
              <div>
                <Label>Task</Label>
                <p className="text-sm font-medium">{selectedIssue?.task?.title}</p>
              </div>
              <div>
                <Label>Issue Type</Label>
                <div className="mt-1">
                  {selectedIssue && (() => {
                    const config = getIssueTypeConfig(selectedIssue);
                    return (
                      <div className="flex items-center gap-2">
                        {getIssueTypeBadge(selectedIssue)}
                        <span className="text-sm text-muted-foreground">{config.description}</span>
                      </div>
                    );
                  })()}
                </div>
              </div>
              <div>
                <Label>Reason Category</Label>
                <Badge variant="outline" className="mt-1">{selectedIssue?.reason_category}</Badge>
              </div>
              <div>
                <Label>Details</Label>
                <p className="text-sm text-muted-foreground mt-1">{selectedIssue?.reason_details}</p>
              </div>
              {selectedIssue?.proposed_changes && (
                <div>
                  <Label>Proposed Changes (Rework)</Label>
                  <p className="text-sm text-muted-foreground mt-1">{selectedIssue.proposed_changes}</p>
                </div>
              )}
              {selectedIssue?.proposed_days_to_deliver && (
                <div>
                  <Label>Days to Deliver</Label>
                  <p className="text-sm font-medium mt-1">{selectedIssue.proposed_days_to_deliver} days</p>
                </div>
              )}
              {selectedIssue?.proposed_days_to_inspect && (
                <div>
                  <Label>Extension Days Requested</Label>
                  <p className="text-sm font-medium mt-1">{selectedIssue.proposed_days_to_inspect} days</p>
                </div>
              )}
              {selectedIssue?.proposed_refund && (
                <div>
                  <Label>Proposed Refund (Discount)</Label>
                  <p className="text-lg font-bold text-orange-500 mt-1">R{selectedIssue.proposed_refund}</p>
                </div>
              )}
              {selectedIssue?.tasker_response && (
                <div>
                  <Label>Tasker Response</Label>
                  <p className="text-sm text-muted-foreground mt-1">{selectedIssue.tasker_response}</p>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setSelectedIssue(null)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default IssuesManagement;
