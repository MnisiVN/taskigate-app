import { useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import { useAdminWebhookInbox } from '@/hooks/useAdminWebhooks';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { RefreshCw, Webhook, CheckCircle, XCircle, Clock, Eye } from 'lucide-react';
import { format } from 'date-fns';
import { ScrollArea } from '@/components/ui/scroll-area';

const WebhookInbox = () => {
  const [providerFilter, setProviderFilter] = useState<string | undefined>();
  const [statusFilter, setStatusFilter] = useState<string | undefined>();
  const [selectedWebhook, setSelectedWebhook] = useState<any>(null);

  const { data: webhooks, isLoading, refetch } = useAdminWebhookInbox({
    provider: providerFilter,
    status: statusFilter,
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'processed':
        return (
          <Badge className="bg-green-500/20 text-green-500 gap-1">
            <CheckCircle className="h-3 w-3" />
            Processed
          </Badge>
        );
      case 'failed':
        return (
          <Badge className="bg-red-500/20 text-red-500 gap-1">
            <XCircle className="h-3 w-3" />
            Failed
          </Badge>
        );
      case 'pending':
        return (
          <Badge className="bg-amber-500/20 text-amber-500 gap-1">
            <Clock className="h-3 w-3" />
            Pending
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const columns = [
    {
      key: 'provider',
      header: 'Provider',
      render: (webhook: any) => (
        <div className="flex items-center gap-2">
          <Webhook className="h-4 w-4 text-muted-foreground" />
          <Badge variant="outline" className="uppercase text-xs">
            {webhook.provider}
          </Badge>
        </div>
      ),
    },
    {
      key: 'event_type',
      header: 'Event Type',
      render: (webhook: any) => (
        <code className="text-xs bg-muted px-2 py-1 rounded">
          {webhook.event_type || 'N/A'}
        </code>
      ),
    },
    {
      key: 'event_id',
      header: 'Event ID',
      render: (webhook: any) => (
        <span className="text-xs font-mono text-muted-foreground">
          {webhook.event_id?.slice(0, 12)}...
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (webhook: any) => getStatusBadge(webhook.status),
    },
    {
      key: 'received_at',
      header: 'Received',
      render: (webhook: any) => (
        <span className="text-sm text-muted-foreground">
          {format(new Date(webhook.received_at), 'dd MMM yyyy HH:mm:ss')}
        </span>
      ),
    },
    {
      key: 'processed_at',
      header: 'Processed',
      render: (webhook: any) => (
        <span className="text-sm text-muted-foreground">
          {webhook.processed_at 
            ? format(new Date(webhook.processed_at), 'dd MMM HH:mm:ss')
            : '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (webhook: any) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setSelectedWebhook(webhook)}
        >
          <Eye className="h-4 w-4 mr-1" />
          View
        </Button>
      ),
    },
  ];

  // Get unique providers for filter
  const providers = [...new Set(webhooks?.map(w => w.provider) || [])];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Webhook Inbox</h1>
            <p className="text-muted-foreground">Debug incoming webhook events from external providers</p>
          </div>
          <Button variant="outline" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>

        <div className="flex gap-4">
          <Select value={providerFilter || 'all'} onValueChange={(v) => setProviderFilter(v === 'all' ? undefined : v)}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filter by provider" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Providers</SelectItem>
              {providers.map(provider => (
                <SelectItem key={provider} value={provider}>
                  {provider.toUpperCase()}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={statusFilter || 'all'} onValueChange={(v) => setStatusFilter(v === 'all' ? undefined : v)}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="processed">Processed</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <AdminDataTable
          columns={columns}
          data={webhooks || []}
          isLoading={isLoading}
          emptyMessage="No webhook events found"
        />

        {/* Webhook Detail Modal */}
        <Dialog open={!!selectedWebhook} onOpenChange={() => setSelectedWebhook(null)}>
          <DialogContent className="max-w-3xl max-h-[80vh]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Webhook className="h-5 w-5" />
                Webhook Details
              </DialogTitle>
            </DialogHeader>
            {selectedWebhook && (
              <ScrollArea className="max-h-[60vh]">
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Provider</p>
                      <Badge variant="outline" className="uppercase mt-1">
                        {selectedWebhook.provider}
                      </Badge>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Status</p>
                      <div className="mt-1">{getStatusBadge(selectedWebhook.status)}</div>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Event Type</p>
                      <code className="text-sm">{selectedWebhook.event_type || 'N/A'}</code>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Event ID</p>
                      <code className="text-xs">{selectedWebhook.event_id}</code>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Received At</p>
                      <p className="text-sm">
                        {format(new Date(selectedWebhook.received_at), 'dd MMM yyyy HH:mm:ss')}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Processed At</p>
                      <p className="text-sm">
                        {selectedWebhook.processed_at 
                          ? format(new Date(selectedWebhook.processed_at), 'dd MMM yyyy HH:mm:ss')
                          : '—'}
                      </p>
                    </div>
                  </div>

                  {selectedWebhook.error_message && (
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">Error Message</p>
                      <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3">
                        <code className="text-sm text-red-400 whitespace-pre-wrap">
                          {selectedWebhook.error_message}
                        </code>
                      </div>
                    </div>
                  )}

                  <div>
                    <p className="text-sm text-muted-foreground mb-2">Payload</p>
                    <div className="bg-muted rounded-lg p-4 overflow-x-auto">
                      <pre className="text-xs">
                        {JSON.stringify(selectedWebhook.payload, null, 2)}
                      </pre>
                    </div>
                  </div>
                </div>
              </ScrollArea>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default WebhookInbox;
