import { useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import { useAdminAuditLog } from '@/hooks/useAdminSettings';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RefreshCw, FileText, User, Settings, DollarSign, Shield } from 'lucide-react';
import { format } from 'date-fns';

const AuditLog = () => {
  const [actionFilter, setActionFilter] = useState<string | undefined>();
  const [entityFilter, setEntityFilter] = useState<string | undefined>();

  const { data: auditLogs, isLoading, refetch } = useAdminAuditLog({
    action: actionFilter,
    entity_type: entityFilter,
  });

  const getActionBadge = (action: string) => {
    const variants: Record<string, string> = {
      create: 'bg-green-500/20 text-green-500',
      update: 'bg-blue-500/20 text-blue-500',
      delete: 'bg-red-500/20 text-red-500',
      approve: 'bg-green-500/20 text-green-500',
      reject: 'bg-orange-500/20 text-orange-500',
      suspend: 'bg-red-500/20 text-red-500',
      unsuspend: 'bg-green-500/20 text-green-500',
      resolve: 'bg-purple-500/20 text-purple-500',
      revoke: 'bg-yellow-500/20 text-yellow-500',
      release: 'bg-emerald-500/20 text-emerald-500',
      refund: 'bg-cyan-500/20 text-cyan-500',
      adjust: 'bg-indigo-500/20 text-indigo-500',
      process: 'bg-teal-500/20 text-teal-500',
    };
    return <Badge className={variants[action] || 'bg-muted'}>{action}</Badge>;
  };

  const getEntityIcon = (entityType: string) => {
    switch (entityType) {
      case 'user':
        return <User className="h-4 w-4" />;
      case 'task':
        return <FileText className="h-4 w-4" />;
      case 'escrow':
        return <DollarSign className="h-4 w-4" />;
      case 'strike':
        return <Shield className="h-4 w-4" />;
      default:
        return <Settings className="h-4 w-4" />;
    }
  };

  const columns = [
    {
      key: 'entity',
      header: 'Entity',
      render: (log: any) => (
        <div className="flex items-center gap-2">
          {getEntityIcon(log.entity_type)}
          <div>
            <Badge variant="outline">{log.entity_type}</Badge>
            <p className="text-sm font-medium mt-1">
              {log.entity_name || <span className="text-muted-foreground font-mono text-xs">{log.entity_id.slice(0, 8)}...</span>}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      render: (log: any) => getActionBadge(log.action),
    },
    {
      key: 'admin_id',
      header: 'Admin',
      render: (log: any) => (
        <span className="text-sm font-medium">
          {log.admin_name || <span className="text-muted-foreground font-mono text-xs">{log.admin_id.slice(0, 8)}...</span>}
        </span>
      ),
    },
    {
      key: 'diff_json',
      header: 'Changes',
      render: (log: any) => (
        log.diff_json && Object.keys(log.diff_json).length > 0 ? (
          <code className="text-xs bg-muted px-2 py-1 rounded max-w-xs truncate block">
            {JSON.stringify(log.diff_json).slice(0, 50)}...
          </code>
        ) : (
          <span className="text-muted-foreground">—</span>
        )
      ),
    },
    {
      key: 'created_at',
      header: 'Time',
      render: (log: any) => (
        <span className="text-sm text-muted-foreground">
          {format(new Date(log.created_at), 'dd MMM yyyy HH:mm')}
        </span>
      ),
    },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Audit Log</h1>
            <p className="text-muted-foreground">Track all admin actions on the platform</p>
          </div>
          <Button variant="outline" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>

        <div className="flex gap-4">
          <Select value={actionFilter || 'all'} onValueChange={(v) => setActionFilter(v === 'all' ? undefined : v)}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filter by action" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Actions</SelectItem>
              <SelectItem value="create">Create</SelectItem>
              <SelectItem value="update">Update</SelectItem>
              <SelectItem value="delete">Delete</SelectItem>
              <SelectItem value="approve">Approve</SelectItem>
              <SelectItem value="reject">Reject</SelectItem>
              <SelectItem value="suspend">Suspend</SelectItem>
              <SelectItem value="unsuspend">Unsuspend</SelectItem>
              <SelectItem value="resolve">Resolve</SelectItem>
              <SelectItem value="revoke">Revoke</SelectItem>
              <SelectItem value="release">Release</SelectItem>
              <SelectItem value="refund">Refund</SelectItem>
              <SelectItem value="adjust">Adjust</SelectItem>
              <SelectItem value="process">Process</SelectItem>
            </SelectContent>
          </Select>

          <Select value={entityFilter || 'all'} onValueChange={(v) => setEntityFilter(v === 'all' ? undefined : v)}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filter by entity" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Entities</SelectItem>
              <SelectItem value="user">User</SelectItem>
              <SelectItem value="task">Task</SelectItem>
              <SelectItem value="escrow">Escrow</SelectItem>
              <SelectItem value="dispute">Dispute</SelectItem>
              <SelectItem value="strike">Strike</SelectItem>
              <SelectItem value="kyc">KYC</SelectItem>
              <SelectItem value="wallet">Wallet</SelectItem>
              <SelectItem value="amendment">Amendment</SelectItem>
              <SelectItem value="template">Template</SelectItem>
              <SelectItem value="referral">Referral</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <AdminDataTable
          columns={columns}
          data={auditLogs || []}
          isLoading={isLoading}
          emptyMessage="No audit logs found"
        />
      </div>
    </AdminLayout>
  );
};

export default AuditLog;
