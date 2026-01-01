import { useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { AdminDataTable, Column } from '@/components/admin/AdminDataTable';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAdminEscalations } from '@/hooks/useAdminTasks';
import { format } from 'date-fns';
import { AlertCircle, Gavel, RefreshCw, Clock, Eye, DollarSign } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Skeleton } from '@/components/ui/skeleton';
import { EscalationDetailSheet } from '@/components/admin/EscalationDetailSheet';
import { ISSUE_TYPE_CONFIG, inferIssueType, IssueType } from '@/lib/issueTypes';
import { cn } from '@/lib/utils';

interface EscalatedTask {
  id: string;
  title: string;
  category_slug?: string;
  budget: number;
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
    issue_type?: string;
    escalated_reason?: string;
    escalated_at?: string;
    proposed_refund?: number;
    proposed_days_to_deliver?: number;
    proposed_days_to_inspect?: number;
    proposed_changes?: string;
  }>;
}

const EscalationsManagement = () => {
  const { data: escalations, isLoading, refetch } = useAdminEscalations();
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const handleOpenReview = (taskId: string) => {
    setSelectedTaskId(taskId);
    setSheetOpen(true);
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
      render: (row) => (
        <Button
          size="sm"
          onClick={() => handleOpenReview(row.id)}
          className="h-8"
        >
          <Eye className="w-4 h-4 mr-1" />
          Review
        </Button>
      ),
    },
  ];

  // Group escalations by issue type for stats
  const issueTypeCounts = (escalations || []).reduce((acc, task) => {
    const amendment = task.amendments?.[0];
    if (amendment) {
      const type = inferIssueType(amendment);
      acc[type] = (acc[type] || 0) + 1;
    }
    return acc;
  }, {} as Record<IssueType, number>);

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
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total Pending
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-destructive" />
                <span className="text-2xl font-bold">{escalations?.length || 0}</span>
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
              <CardTitle>Escalated Tasks</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Click "Review" to see full details and make a decision
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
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
                <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium">No escalations</h3>
                <p className="text-muted-foreground">
                  There are no escalated issues requiring review.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Escalation Detail Sheet */}
      <EscalationDetailSheet
        taskId={selectedTaskId}
        open={sheetOpen}
        onOpenChange={(open) => {
          setSheetOpen(open);
          if (!open) {
            setSelectedTaskId(null);
            refetch(); // Refresh list when closing
          }
        }}
      />
    </AdminLayout>
  );
};

export default EscalationsManagement;
