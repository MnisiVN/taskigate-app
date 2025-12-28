import { useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { RefreshCw, Bell, Send, Users } from 'lucide-react';
import { format } from 'date-fns';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

const NotificationsManagement = () => {
  const [showSendDialog, setShowSendDialog] = useState(false);
  const [sending, setSending] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    message: '',
    type: 'task_status_changed' as const,
    targetType: 'all',
  });

  const { data: notifications, isLoading, refetch } = useQuery({
    queryKey: ['admin-notifications'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;
      return data;
    },
  });

  const getTypeBadge = (type: string) => {
    const variants: Record<string, string> = {
      new_bid: 'bg-blue-500/20 text-blue-500',
      bid_accepted: 'bg-green-500/20 text-green-500',
      bid_rejected: 'bg-red-500/20 text-red-500',
      task_completed: 'bg-green-500/20 text-green-500',
      new_message: 'bg-purple-500/20 text-purple-500',
      dispute_created: 'bg-orange-500/20 text-orange-500',
    };
    return <Badge className={variants[type] || 'bg-muted'}>{type.replace(/_/g, ' ')}</Badge>;
  };

  const handleSendNotification = async () => {
    if (!formData.title || !formData.message) {
      toast.error('Please fill in all fields');
      return;
    }

    setSending(true);
    try {
      // Get target users based on selection
      let targetUsers: string[] = [];
      
      if (formData.targetType === 'all') {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('user_id');
        targetUsers = profiles?.map(p => p.user_id) || [];
      } else if (formData.targetType === 'taskers') {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('user_id')
          .eq('role', 'tasker');
        targetUsers = profiles?.map(p => p.user_id) || [];
      } else if (formData.targetType === 'clients') {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('user_id')
          .eq('role', 'client');
        targetUsers = profiles?.map(p => p.user_id) || [];
      }

      // Create notifications for all target users
      const notifications = targetUsers.map(userId => ({
        user_id: userId,
        title: formData.title,
        message: formData.message,
        type: formData.type,
        read: false,
      }));

      if (notifications.length > 0) {
        const { error } = await supabase
          .from('notifications')
          .insert(notifications);

        if (error) throw error;
      }

      toast.success(`Sent to ${notifications.length} users`);
      setShowSendDialog(false);
      setFormData({ title: '', message: '', type: 'task_status_changed', targetType: 'all' });
      refetch();
    } catch (err: any) {
      toast.error(err.message || 'Failed to send notifications');
    } finally {
      setSending(false);
    }
  };

  const columns = [
    {
      key: 'title',
      header: 'Title',
      render: (n: any) => (
        <div>
          <p className="font-medium">{n.title}</p>
          <p className="text-xs text-muted-foreground line-clamp-1">{n.message}</p>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      render: (n: any) => getTypeBadge(n.type),
    },
    {
      key: 'user_id',
      header: 'User',
      render: (n: any) => (
        <span className="text-xs font-mono text-muted-foreground">
          {n.user_id.slice(0, 8)}...
        </span>
      ),
    },
    {
      key: 'read',
      header: 'Status',
      render: (n: any) => (
        <Badge variant={n.read ? 'secondary' : 'default'}>
          {n.read ? 'Read' : 'Unread'}
        </Badge>
      ),
    },
    {
      key: 'created_at',
      header: 'Sent',
      render: (n: any) => (
        <span className="text-sm text-muted-foreground">
          {format(new Date(n.created_at), 'dd MMM yyyy HH:mm')}
        </span>
      ),
    },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Notifications</h1>
            <p className="text-muted-foreground">View and send platform notifications</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => refetch()}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
            <Button onClick={() => setShowSendDialog(true)}>
              <Send className="h-4 w-4 mr-2" />
              Send Notification
            </Button>
          </div>
        </div>

        <AdminDataTable
          columns={columns}
          data={notifications || []}
          isLoading={isLoading}
          emptyMessage="No notifications found"
        />

        <Dialog open={showSendDialog} onOpenChange={setShowSendDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Send Notification</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div>
                <Label>Target Audience</Label>
                <Select
                  value={formData.targetType}
                  onValueChange={(v) => setFormData({ ...formData, targetType: v })}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Users</SelectItem>
                    <SelectItem value="taskers">Taskers Only</SelectItem>
                    <SelectItem value="clients">Clients Only</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Title</Label>
                <Input
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="mt-1"
                  placeholder="Notification title"
                />
              </div>
              <div>
                <Label>Message</Label>
                <Textarea
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  className="mt-1"
                  placeholder="Notification message"
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowSendDialog(false)}>Cancel</Button>
              <Button onClick={handleSendNotification} disabled={sending}>
                {sending ? 'Sending...' : 'Send to All'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default NotificationsManagement;