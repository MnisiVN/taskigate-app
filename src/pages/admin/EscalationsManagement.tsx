import { useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { AdminDataTable, Column } from '@/components/admin/AdminDataTable';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAdminEscalations } from '@/hooks/useAdminTasks';
import { useResolveEscalation } from '@/hooks/useEscalation';
import { format } from 'date-fns';
import { AlertCircle, Gavel, RefreshCw, Clock, Percent, Check, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Skeleton } from '@/components/ui/skeleton';

type DecisionType = 'discount' | 'rework' | 'extend_inspection' | 'accept_as_is';

interface EscalatedTask {
  id: string;
  title: string;
  category_slug?: string;
  budget: number;
  client?: { first_name: string | null; last_name: string | null };
  tasker?: { first_name: string | null; last_name: string | null };
  amendments?: Array<{
    id: string;
    issue_type?: string;
    escalated_reason?: string;
    escalated_at?: string;
    proposed_refund?: number;
  }>;
}

interface ResolveDialogState {
  open: boolean;
  escalation: EscalatedTask | null;
  decisionType: DecisionType | null;
  discount: string;
  daysToDeliver: string;
  daysToInspect: string;
  decision: string;
}

const EscalationsManagement = () => {
  const { data: escalations, isLoading, refetch } = useAdminEscalations();
  const resolveEscalation = useResolveEscalation();

  const [resolveDialog, setResolveDialog] = useState<ResolveDialogState>({
    open: false,
    escalation: null,
    decisionType: null,
    discount: '',
    daysToDeliver: '3',
    daysToInspect: '3',
    decision: '',
  });

  const handleOpenResolve = (escalation: EscalatedTask, decisionType: DecisionType) => {
    setResolveDialog({
      open: true,
      escalation,
      decisionType,
      discount: '',
      daysToDeliver: '3',
      daysToInspect: '3',
      decision: getDefaultDecision(decisionType),
    });
  };

  const getDefaultDecision = (type: DecisionType): string => {
    switch (type) {
      case 'discount':
        return 'After reviewing the evidence, we have determined a partial refund is appropriate.';
      case 'rework':
        return 'The tasker must complete the requested corrections within the extended timeframe.';
      case 'extend_inspection':
        return 'Additional time has been granted for the client to review the completed work.';
      case 'accept_as_is':
        return 'After review, the work meets acceptable standards and will be approved as completed.';
      default:
        return '';
    }
  };

  const handleResolve = async () => {
    if (!resolveDialog.escalation || !resolveDialog.decisionType) return;

    const latestAmendment = resolveDialog.escalation.amendments?.[0];
    if (!latestAmendment) return;

    await resolveEscalation.mutateAsync({
      amendmentId: latestAmendment.id,
      decision: resolveDialog.decision,
      decisionType: resolveDialog.decisionType,
      discount: resolveDialog.decisionType === 'discount' ? Number(resolveDialog.discount) : undefined,
      daysToDeliver: resolveDialog.decisionType === 'rework' ? Number(resolveDialog.daysToDeliver) : undefined,
      daysToInspect: resolveDialog.decisionType === 'extend_inspection' ? Number(resolveDialog.daysToInspect) : undefined,
    });

    setResolveDialog({
      open: false,
      escalation: null,
      decisionType: null,
      discount: '',
      daysToDeliver: '',
      daysToInspect: '',
      decision: '',
    });
  };

  const getDecisionTypeLabel = (type: DecisionType | null): string => {
    switch (type) {
      case 'discount':
        return 'Apply Discount';
      case 'rework':
        return 'Require Rework';
      case 'extend_inspection':
        return 'Extend Inspection';
      case 'accept_as_is':
        return 'Accept As-Is';
      default:
        return 'Resolve';
    }
  };

  const columns: Column<EscalatedTask>[] = [
    {
      key: 'title',
      header: 'Task',
      render: (row) => (
        <div className="max-w-[200px]">
          <Link 
            to={`/tasks/${row.id}`} 
            className="font-medium text-primary hover:underline flex items-center gap-1"
          >
            {row.title}
            <ExternalLink className="w-3 h-3" />
          </Link>
          <p className="text-xs text-muted-foreground truncate mt-0.5">
            {row.category_slug || 'No category'}
          </p>
        </div>
      ),
    },
    {
      key: 'client',
      header: 'Client',
      render: (row) => (
        <div>
          <p className="font-medium">
            {row.client?.first_name} {row.client?.last_name}
          </p>
        </div>
      ),
    },
    {
      key: 'tasker',
      header: 'Tasker',
      render: (row) => (
        <div>
          <p className="font-medium">
            {row.tasker?.first_name} {row.tasker?.last_name}
          </p>
        </div>
      ),
    },
    {
      key: 'issue_type',
      header: 'Issue Type',
      render: (row) => {
        const amendment = row.amendments?.[0];
        const issueType = amendment?.issue_type;
        
        const typeConfig: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
          discount: { label: 'Discount Requested', variant: 'destructive' },
          rework: { label: 'Rework Required', variant: 'secondary' },
          extend_inspection: { label: 'Extend Review', variant: 'outline' },
        };
        
        const config = typeConfig[issueType || ''] || { label: issueType || 'Unknown', variant: 'default' as const };
        
        return (
          <Badge variant={config.variant}>
            {config.label}
          </Badge>
        );
      },
    },
    {
      key: 'escalated_reason',
      header: 'Escalation Reason',
      render: (row) => {
        const amendment = row.amendments?.[0];
        return (
          <p className="text-sm text-muted-foreground max-w-[200px] truncate">
            {amendment?.escalated_reason || 'No reason provided'}
          </p>
        );
      },
    },
    {
      key: 'escalated_at',
      header: 'Escalated At',
      render: (row) => {
        const amendment = row.amendments?.[0];
        return amendment?.escalated_at ? (
          <span className="text-sm text-muted-foreground">
            {format(new Date(amendment.escalated_at), 'MMM d, yyyy HH:mm')}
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
      header: 'Actions',
      render: (row) => (
        <div className="flex gap-1 flex-wrap">
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleOpenResolve(row, 'discount')}
            className="h-7 px-2 text-xs"
          >
            <Percent className="w-3 h-3 mr-1" />
            Discount
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleOpenResolve(row, 'rework')}
            className="h-7 px-2 text-xs"
          >
            <RefreshCw className="w-3 h-3 mr-1" />
            Rework
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleOpenResolve(row, 'extend_inspection')}
            className="h-7 px-2 text-xs"
          >
            <Clock className="w-3 h-3 mr-1" />
            Extend
          </Button>
          <Button
            size="sm"
            variant="default"
            onClick={() => handleOpenResolve(row, 'accept_as_is')}
            className="h-7 px-2 text-xs"
          >
            <Check className="w-3 h-3 mr-1" />
            Accept
          </Button>
        </div>
      ),
    },
  ];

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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Pending Escalations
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
                Avg. Time to Resolve
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-muted-foreground" />
                <span className="text-2xl font-bold">--</span>
                <span className="text-sm text-muted-foreground">hours</span>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total Value at Risk
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Gavel className="w-5 h-5 text-muted-foreground" />
                <span className="text-2xl font-bold">
                  R{escalations?.reduce((sum, e) => sum + (e.budget || 0), 0).toLocaleString() || '0'}
                </span>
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
                Tasks requiring marketplace review and decision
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

      {/* Resolve Dialog */}
      <Dialog open={resolveDialog.open} onOpenChange={(open) => setResolveDialog(prev => ({ ...prev, open }))}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Gavel className="w-5 h-5" />
              {getDecisionTypeLabel(resolveDialog.decisionType)}
            </DialogTitle>
            <DialogDescription>
              Resolve this escalation for "{resolveDialog.escalation?.title}"
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Issue Summary */}
            <div className="p-3 rounded-lg bg-muted/50 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Task Budget:</span>
                <span className="font-medium">R{resolveDialog.escalation?.budget?.toLocaleString()}</span>
              </div>
              {resolveDialog.escalation?.amendments?.[0]?.proposed_refund && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Client Requested:</span>
                  <span className="font-medium text-destructive">
                    R{resolveDialog.escalation?.amendments[0].proposed_refund.toLocaleString()} refund
                  </span>
                </div>
              )}
            </div>

            {/* Decision-specific inputs */}
            {resolveDialog.decisionType === 'discount' && (
              <div className="space-y-2">
                <Label htmlFor="discount">Discount Amount (R)</Label>
                <Input
                  id="discount"
                  type="number"
                  placeholder="Enter discount amount"
                  value={resolveDialog.discount}
                  onChange={(e) => setResolveDialog(prev => ({ ...prev, discount: e.target.value }))}
                />
                <p className="text-xs text-muted-foreground">
                  This amount will be refunded to the client
                </p>
              </div>
            )}

            {resolveDialog.decisionType === 'rework' && (
              <div className="space-y-2">
                <Label htmlFor="daysToDeliver">Days to Complete Rework</Label>
                <Select 
                  value={resolveDialog.daysToDeliver} 
                  onValueChange={(value) => setResolveDialog(prev => ({ ...prev, daysToDeliver: value }))}
                >
                  <SelectTrigger id="daysToDeliver">
                    <SelectValue placeholder="Select days" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1 day</SelectItem>
                    <SelectItem value="2">2 days</SelectItem>
                    <SelectItem value="3">3 days</SelectItem>
                    <SelectItem value="5">5 days</SelectItem>
                    <SelectItem value="7">7 days</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            {resolveDialog.decisionType === 'extend_inspection' && (
              <div className="space-y-2">
                <Label htmlFor="daysToInspect">Additional Inspection Days</Label>
                <Select 
                  value={resolveDialog.daysToInspect} 
                  onValueChange={(value) => setResolveDialog(prev => ({ ...prev, daysToInspect: value }))}
                >
                  <SelectTrigger id="daysToInspect">
                    <SelectValue placeholder="Select days" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1 day</SelectItem>
                    <SelectItem value="2">2 days</SelectItem>
                    <SelectItem value="3">3 days</SelectItem>
                    <SelectItem value="5">5 days</SelectItem>
                    <SelectItem value="7">7 days</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Decision explanation */}
            <div className="space-y-2">
              <Label htmlFor="decision">Decision Explanation</Label>
              <Textarea
                id="decision"
                placeholder="Explain the decision to both parties..."
                value={resolveDialog.decision}
                onChange={(e) => setResolveDialog(prev => ({ ...prev, decision: e.target.value }))}
                rows={3}
              />
              <p className="text-xs text-muted-foreground">
                This will be sent to both the client and tasker
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setResolveDialog(prev => ({ ...prev, open: false }))}
            >
              Cancel
            </Button>
            <Button
              onClick={handleResolve}
              disabled={resolveEscalation.isPending || !resolveDialog.decision}
            >
              {resolveEscalation.isPending ? 'Resolving...' : 'Confirm Resolution'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default EscalationsManagement;
