import { useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { AdminDataTable, Column } from '@/components/admin/AdminDataTable';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAdminEscalations } from '@/hooks/useAdminTasks';
import { format } from 'date-fns';
import { AlertCircle, RefreshCw, Clock, Eye, DollarSign, CheckCircle2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Skeleton } from '@/components/ui/skeleton';
import { ISSUE_TYPE_CONFIG, inferIssueType, IssueType } from '@/lib/issueTypes';
import { cn } from '@/lib/utils';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

type EscalationStatusFilter = 'pending' | 'resolved' | 'all';

interface EscalatedTask {
  id: string;
  title: string;
  category_slug?: string;
  budget: number;
  status?: string;
  client?: { 
    user_id?: string;
    first_name: string | null; 
    last_name: string | null;
    avatar_url?: string | null;
  };
  tasker?: { 
    user_id?: string;
    first_name: string | null; 
    last_name: string | null;
    avatar_url?: string | null;
  };
  amendments?: Array<{
    id: string;
    status?: string;
    issue_type?: string;
    escalated_reason?: string;
    escalated_at?: string;
    marketplace_decided_at?: string;
    marketplace_decision?: string;
    proposed_refund?: number;
    proposed_days_to_deliver?: number;
    proposed_days_to_inspect?: number;
    proposed_changes?: string;
  }>;
}

const EscalationsManagement = () => {
  const [statusFilter, setStatusFilter] = useState<EscalationStatusFilter>('pending');
  const { data: escalations, isLoading, refetch } = useAdminEscalations(statusFilter);
  // Always fetch pending for stats (independent of filter)
  const { data: pendingEscalations } = useAdminEscalations('pending');
  const { data: resolvedEscalations } = useAdminEscalations('resolved');
  const navigate = useNavigate();

  const handleOpenReview = (taskId: string) => {
    navigate(`/admin/tasks/escalations/${taskId}`);
  };

  const columns: Column<EscalatedTask>[] = [
    {
      key: 'title',
      header: 'Task',
      render: (row) => (
        <div className="max-w-[180px]">
          <p className="font-medium truncate">{row.title}</p>
          <p className="text-xs text-muted-foreground truncate mt-0.5">
            {row.category_slug || 'No category'}
          </p>
        </div>
      ),
    },
    {
      key: 'parties',
      header: 'Parties',
      render: (row) => (
        <div className="text-sm">
          <p><span className="text-muted-foreground">Client:</span> {row.client?.first_name} {row.client?.last_name}</p>
          <p><span className="text-muted-foreground">Tasker:</span> {row.tasker?.first_name || '-'} {row.tasker?.last_name || ''}</p>
        </div>
      ),
    },
    {
      key: 'issue_type',
      header: 'Issue Type',
      render: (row) => {
        const amendment = row.amendments?.[0];
        if (!amendment) return <Badge variant="outline">Unknown</Badge>;
        
        const issueType = inferIssueType(amendment);
        const config = ISSUE_TYPE_CONFIG[issueType];
        
        return (
          <div className="flex items-center gap-2">
            <config.icon className={cn("w-4 h-4", config.colorClass)} />
            <span className="text-sm font-medium">{config.shortLabel}</span>
          </div>
        );
      },
    },
    {
      key: 'request',
      header: 'Request',
      render: (row) => {
        const amendment = row.amendments?.[0];
        if (!amendment) return <span className="text-muted-foreground">-</span>;
        
        const issueType = inferIssueType(amendment);
        
        if (issueType === 'discount' && amendment.proposed_refund) {
          return (
            <span className="font-medium text-destructive">
              R{amendment.proposed_refund.toLocaleString()} refund
            </span>
          );
        }
        if (issueType === 'rework' && amendment.proposed_days_to_deliver) {
          return (
            <span className="font-medium">
              {amendment.proposed_days_to_deliver} days to fix
            </span>
          );
        }
        if (issueType === 'extend_inspection' && amendment.proposed_days_to_inspect) {
          return (
            <span className="font-medium">
              {amendment.proposed_days_to_inspect} extra days
            </span>
          );
        }
        return <span className="text-muted-foreground">-</span>;
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => {
        const amendment = row.amendments?.[0];
        const isResolved = amendment?.status === 'resolved' && amendment?.marketplace_decided_at;
        return isResolved ? (
          <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/20">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            Resolved
          </Badge>
        ) : (
          <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/20">
            <Clock className="w-3 h-3 mr-1" />
            Pending
          </Badge>
        );
      },
    },
    {
      key: 'escalated_at',
      header: 'Escalated',
      render: (row) => {
        const amendment = row.amendments?.[0];
        return amendment?.escalated_at ? (
          <span className="text-sm text-muted-foreground">
            {format(new Date(amendment.escalated_at), 'MMM d, HH:mm')}
          </span>
        ) : (
          <span className="text-sm text-muted-foreground">-</span>
        );
      },
    },
    {
      key: 'budget',
      header: 'Budget',
      render: (row) => (
        <span className="font-medium">
          R{row.budget?.toLocaleString()}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      render: (row) => {
        const amendment = row.amendments?.[0];
        const isResolved = amendment?.status === 'resolved' && amendment?.marketplace_decided_at;
        return (
          <Button
            size="sm"
            variant={isResolved ? "outline" : "default"}
            onClick={() => handleOpenReview(row.id)}
            className="h-8"
          >
            <Eye className="w-4 h-4 mr-1" />
            {isResolved ? 'View' : 'Review'}
          </Button>
        );
      },
    },
  ];

  // Group PENDING escalations by issue type for stats (always use pending data)
  const issueTypeCounts = (pendingEscalations || []).reduce((acc, task) => {
    const amendment = task.amendments?.[0];
    if (amendment) {
      const type = inferIssueType(amendment);
      acc[type] = (acc[type] || 0) + 1;
    }
    return acc;
  }, {} as Record<IssueType, number>);

  const pendingCount = pendingEscalations?.length || 0;
  const resolvedCount = resolvedEscalations?.length || 0;

  if (isLoading) {
    return (
      <AdminLayout>
        <div className="space-y-4">
          <div>
            <h1 className="text-2xl font-bold">Escalations</h1>
            <p className="text-muted-foreground">Review and resolve escalated issues</p>
          </div>
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold">Escalations</h1>
          <p className="text-muted-foreground">Review and resolve escalated issues</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Pending
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-destructive" />
                <span className="text-2xl font-bold">{pendingCount}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Resolved
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-green-500" />
                <span className="text-2xl font-bold">{resolvedCount}</span>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Discount Requests
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-amber-500" />
                <span className="text-2xl font-bold">{issueTypeCounts.discount || 0}</span>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Rework Requests
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <RefreshCw className="w-5 h-5 text-blue-500" />
                <span className="text-2xl font-bold">{issueTypeCounts.rework || 0}</span>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Extension Requests
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-purple-500" />
                <span className="text-2xl font-bold">{issueTypeCounts.extend_inspection || 0}</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Data Table */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>
                {statusFilter === 'pending' ? 'Pending Escalations' : 
                 statusFilter === 'resolved' ? 'Resolved Escalations' : 'All Escalations'}
              </CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                {statusFilter === 'resolved' 
                  ? 'Historical view of resolved escalations for reference'
                  : 'Click "Review" to see full details and make a decision'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as EscalationStatusFilter)}>
                <SelectTrigger className="w-[140px] h-9">
                  <SelectValue placeholder="Filter status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="resolved">Resolved</SelectItem>
                  <SelectItem value="all">All</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" size="sm" onClick={() => refetch()}>
                <RefreshCw className="w-4 h-4 mr-2" />
                Refresh
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {escalations && escalations.length > 0 ? (
              <AdminDataTable
                columns={columns}
                data={escalations as EscalatedTask[]}
                searchPlaceholder="Search escalations..."
                searchKey="title"
              />
            ) : (
              <div className="text-center py-12">
                {statusFilter === 'resolved' ? (
                  <CheckCircle2 className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                ) : (
                  <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                )}
                <h3 className="text-lg font-medium">
                  {statusFilter === 'pending' ? 'No pending escalations' :
                   statusFilter === 'resolved' ? 'No resolved escalations' : 'No escalations'}
                </h3>
                <p className="text-muted-foreground">
                  {statusFilter === 'pending' 
                    ? 'There are no escalated issues requiring review.'
                    : statusFilter === 'resolved'
                    ? 'No historical escalation records found.'
                    : 'There are no escalation records.'}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
};

export default EscalationsManagement;
