import { useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import { useAdminDisputes, useResolveDispute } from '@/hooks/useAdminTasks';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { AlertTriangle, CheckCircle, RefreshCw } from 'lucide-react';
import { format } from 'date-fns';

const DisputesManagement = () => {
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedDispute, setSelectedDispute] = useState<any>(null);
  const [resolution, setResolution] = useState('');
  const [issueStrike, setIssueStrike] = useState(false);
  const [strikeReason, setStrikeReason] = useState('');

  const { data: disputes, isLoading, refetch } = useAdminDisputes(statusFilter);
  const resolveDispute = useResolveDispute();

  const handleResolve = () => {
    if (selectedDispute && resolution) {
      resolveDispute.mutate({
        disputeId: selectedDispute.id,
        resolution,
        issueStrike,
        strikeUserId: issueStrike ? selectedDispute.opener_id : undefined,
        strikeReason: issueStrike ? strikeReason : undefined,
      }, {
        onSuccess: () => {
          setSelectedDispute(null);
          setResolution('');
          setIssueStrike(false);
          setStrikeReason('');
        }
      });
    }
  };

  const columns = [
    {
      key: 'context',
      header: 'Context',
      render: (dispute: any) => (
        <div>
          <Badge variant="outline">{dispute.context_type}</Badge>
          <p className="text-xs text-muted-foreground mt-1 font-mono">
            {dispute.context_id.slice(0, 8)}...
          </p>
        </div>
      ),
    },
    {
      key: 'reason',
      header: 'Reason',
      render: (dispute: any) => (
        <p className="text-sm max-w-xs truncate">{dispute.reason}</p>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (dispute: any) => (
        <Badge className={dispute.status === 'open' ? 'bg-orange-500/20 text-orange-500' : 'bg-green-500/20 text-green-500'}>
          {dispute.status === 'open' ? (
            <><AlertTriangle className="h-3 w-3 mr-1" /> Open</>
          ) : (
            <><CheckCircle className="h-3 w-3 mr-1" /> Resolved</>
          )}
        </Badge>
      ),
    },
    {
      key: 'evidence',
      header: 'Evidence',
      render: (dispute: any) => (
        <span className="text-sm">{dispute.evidence_urls?.length || 0} files</span>
      ),
    },
    {
      key: 'created_at',
      header: 'Opened',
      render: (dispute: any) => (
        <span className="text-sm text-muted-foreground">
          {format(new Date(dispute.created_at), 'dd MMM yyyy')}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (dispute: any) => (
        dispute.status === 'open' ? (
          <Button size="sm" onClick={() => setSelectedDispute(dispute)}>
            Resolve
          </Button>
        ) : (
          <Button size="sm" variant="outline" onClick={() => setSelectedDispute(dispute)}>
            View
          </Button>
        )
      ),
    },
  ];

  const openCount = disputes?.filter(d => d.status === 'open').length || 0;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Disputes Center</h1>
            <p className="text-muted-foreground">
              {openCount > 0 ? `${openCount} open dispute(s) requiring attention` : 'No open disputes'}
            </p>
          </div>
          <Button variant="outline" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>

        <div className="flex gap-4">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Disputes</SelectItem>
              <SelectItem value="open">Open</SelectItem>
              <SelectItem value="resolved">Resolved</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <AdminDataTable
          columns={columns}
          data={disputes || []}
          isLoading={isLoading}
          searchPlaceholder="Search disputes..."
          searchKeys={['reason', 'context_id', 'status'] as any}
        />

        <Dialog open={!!selectedDispute} onOpenChange={() => setSelectedDispute(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Resolve Dispute</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div>
                <Label>Dispute Reason</Label>
                <p className="text-sm text-muted-foreground mt-1">{selectedDispute?.reason}</p>
              </div>
              
              {selectedDispute?.evidence_urls?.length > 0 && (
                <div>
                  <Label>Evidence Files</Label>
                  <div className="flex gap-2 mt-1 flex-wrap">
                    {selectedDispute.evidence_urls.map((url: string, i: number) => (
                      <a 
                        key={i} 
                        href={url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-sm text-primary hover:underline"
                      >
                        File {i + 1}
                      </a>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <Label>Resolution Notes</Label>
                <Textarea
                  value={resolution}
                  onChange={(e) => setResolution(e.target.value)}
                  placeholder="Describe how this dispute was resolved..."
                  className="mt-1"
                  rows={4}
                />
              </div>

              <div className="flex items-center gap-2">
                <Checkbox 
                  id="issueStrike" 
                  checked={issueStrike} 
                  onCheckedChange={(v) => setIssueStrike(v as boolean)} 
                />
                <Label htmlFor="issueStrike" className="cursor-pointer">
                  Issue strike to the party at fault
                </Label>
              </div>

              {issueStrike && (
                <div>
                  <Label>Strike Reason</Label>
                  <Input
                    value={strikeReason}
                    onChange={(e) => setStrikeReason(e.target.value)}
                    placeholder="Reason for strike..."
                    className="mt-1"
                  />
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setSelectedDispute(null)}>
                {selectedDispute?.status === 'open' ? 'Cancel' : 'Close'}
              </Button>
              {selectedDispute?.status === 'open' && (
                <Button onClick={handleResolve} disabled={!resolution || resolveDispute.isPending}>
                  Resolve Dispute
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default DisputesManagement;
