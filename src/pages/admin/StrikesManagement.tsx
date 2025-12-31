import { useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { AdminDataTable, Column } from '@/components/admin/AdminDataTable';
import { useAdminStrikes, Strike, useIssueStrike, useRevokeStrike } from '@/hooks/useAdminStrikes';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { format } from 'date-fns';
import { MoreHorizontal, Plus, Undo2, AlertTriangle, AlertCircle, AlertOctagon, RefreshCw } from 'lucide-react';

const StrikesManagement = () => {
  const [includeRevoked, setIncludeRevoked] = useState(false);
  const [issueDialog, setIssueDialog] = useState(false);
  const [revokeDialog, setRevokeDialog] = useState<{ open: boolean; strike: Strike | null }>({
    open: false,
    strike: null,
  });
  const [revokeReason, setRevokeReason] = useState('');
  const [newStrike, setNewStrike] = useState({
    userId: '',
    reason: '',
    severity: 'minor' as 'minor' | 'major' | 'critical',
    notes: '',
    expiresInDays: '',
  });

  const { data: strikes, isLoading, refetch } = useAdminStrikes(includeRevoked);
  const issueStrike = useIssueStrike();
  const revokeStrike = useRevokeStrike();

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'critical':
        return <Badge variant="destructive"><AlertOctagon className="w-3 h-3 mr-1" />Critical</Badge>;
      case 'major':
        return <Badge className="bg-orange-500/10 text-orange-500"><AlertCircle className="w-3 h-3 mr-1" />Major</Badge>;
      default:
        return <Badge className="bg-amber-500/10 text-amber-500"><AlertTriangle className="w-3 h-3 mr-1" />Minor</Badge>;
    }
  };

  const columns: Column<Strike>[] = [
    {
      key: 'user',
      header: 'User',
      render: (strike) => (
        <div className="flex items-center gap-3">
          <Avatar className="h-9 w-9">
            <AvatarImage src={strike.profile?.avatar_url || undefined} />
            <AvatarFallback>
              {strike.profile?.first_name?.[0]}{strike.profile?.last_name?.[0]}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="font-medium">
              {strike.profile?.first_name} {strike.profile?.last_name}
            </p>
            <p className="text-xs text-muted-foreground font-mono">{strike.user_id.slice(0, 8)}...</p>
          </div>
        </div>
      ),
    },
    {
      key: 'severity',
      header: 'Severity',
      render: (strike) => getSeverityBadge(strike.severity),
      sortable: true,
    },
    {
      key: 'reason',
      header: 'Reason',
      render: (strike) => (
        <p className="max-w-[300px] truncate">{strike.reason}</p>
      ),
    },
    {
      key: 'issued_at',
      header: 'Issued',
      render: (strike) => format(new Date(strike.issued_at), 'PP'),
      sortable: true,
    },
    {
      key: 'expires_at',
      header: 'Expires',
      render: (strike) => strike.expires_at 
        ? format(new Date(strike.expires_at), 'PP')
        : <span className="text-muted-foreground">Never</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (strike) => {
        if (strike.revoked_at) {
          return <Badge variant="outline">Revoked</Badge>;
        }
        if (strike.expires_at && new Date(strike.expires_at) < new Date()) {
          return <Badge variant="secondary">Expired</Badge>;
        }
        return <Badge className="bg-red-500/10 text-red-500">Active</Badge>;
      },
    },
    {
      key: 'actions',
      header: '',
      render: (strike) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {!strike.revoked_at && (
              <DropdownMenuItem onClick={() => setRevokeDialog({ open: true, strike })}>
                <Undo2 className="h-4 w-4 mr-2" />
                Revoke Strike
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  const handleIssue = () => {
    issueStrike.mutate({
      userId: newStrike.userId,
      reason: newStrike.reason,
      severity: newStrike.severity,
      notes: newStrike.notes || undefined,
      expiresInDays: newStrike.expiresInDays ? parseInt(newStrike.expiresInDays) : undefined,
    });
    setIssueDialog(false);
    setNewStrike({ userId: '', reason: '', severity: 'minor', notes: '', expiresInDays: '' });
  };

  const handleRevoke = () => {
    if (revokeDialog.strike && revokeReason) {
      revokeStrike.mutate({
        strikeId: revokeDialog.strike.id,
        reason: revokeReason,
      });
      setRevokeDialog({ open: false, strike: null });
      setRevokeReason('');
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Strikes Management</h1>
            <p className="text-muted-foreground">
              View and manage user strikes
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => refetch()}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
            <Button onClick={() => setIssueDialog(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Issue Strike
            </Button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Switch
              id="include-revoked"
              checked={includeRevoked}
              onCheckedChange={setIncludeRevoked}
            />
            <Label htmlFor="include-revoked">Include revoked strikes</Label>
          </div>
        </div>

        {/* Data Table */}
        <AdminDataTable
          data={strikes || []}
          columns={columns}
          isLoading={isLoading}
          searchPlaceholder="Search strikes..."
          searchKeys={['reason', 'user_id'] as any}
        />

        {/* Issue Strike Dialog */}
        <Dialog open={issueDialog} onOpenChange={setIssueDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Issue New Strike</DialogTitle>
              <DialogDescription>
                Issue a strike against a user for policy violations.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>User ID</Label>
                <Input
                  value={newStrike.userId}
                  onChange={(e) => setNewStrike({ ...newStrike, userId: e.target.value })}
                  placeholder="User UUID"
                />
              </div>
              <div className="space-y-2">
                <Label>Severity</Label>
                <Select
                  value={newStrike.severity}
                  onValueChange={(v: any) => setNewStrike({ ...newStrike, severity: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="minor">Minor</SelectItem>
                    <SelectItem value="major">Major</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Reason</Label>
                <Textarea
                  value={newStrike.reason}
                  onChange={(e) => setNewStrike({ ...newStrike, reason: e.target.value })}
                  placeholder="Reason for the strike..."
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label>Notes (optional)</Label>
                <Textarea
                  value={newStrike.notes}
                  onChange={(e) => setNewStrike({ ...newStrike, notes: e.target.value })}
                  placeholder="Internal notes..."
                  rows={2}
                />
              </div>
              <div className="space-y-2">
                <Label>Expires in (days, optional)</Label>
                <Input
                  type="number"
                  value={newStrike.expiresInDays}
                  onChange={(e) => setNewStrike({ ...newStrike, expiresInDays: e.target.value })}
                  placeholder="Leave empty for permanent"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIssueDialog(false)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleIssue}
                disabled={!newStrike.userId || !newStrike.reason}
              >
                Issue Strike
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Revoke Strike Dialog */}
        <Dialog open={revokeDialog.open} onOpenChange={(open) => setRevokeDialog({ open, strike: revokeDialog.strike })}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Revoke Strike</DialogTitle>
              <DialogDescription>
                Provide a reason for revoking this strike.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Revocation Reason</Label>
                <Textarea
                  value={revokeReason}
                  onChange={(e) => setRevokeReason(e.target.value)}
                  placeholder="Reason for revoking..."
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setRevokeDialog({ open: false, strike: null })}>
                Cancel
              </Button>
              <Button onClick={handleRevoke} disabled={!revokeReason}>
                Revoke Strike
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default StrikesManagement;
