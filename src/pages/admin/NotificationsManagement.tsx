import { useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { RefreshCw, Bell, Send, Users, Smartphone, User, Search } from 'lucide-react';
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
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';

const NotificationsManagement = () => {
  const [showSendDialog, setShowSendDialog] = useState(false);
  const [sending, setSending] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    message: '',
    type: 'task_status_changed' as const,
    targetType: 'all',
    specificUserId: '',
    sendPush: true,
    sendInApp: true,
  });
  const [userSearch, setUserSearch] = useState('');
  const [searchResults, setSearchResults] = useState<Array<{ user_id: string; first_name: string | null; last_name: string | null; role: string }>>([]);
  const [searching, setSearching] = useState(false);

  const searchUsers = async (query: string) => {
    if (!query || query.length < 2) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    try {
      const { data } = await supabase
        .from('profiles')
        .select('user_id, first_name, last_name, role')
        .or(`first_name.ilike.%${query}%,last_name.ilike.%${query}%,user_id.ilike.%${query}%`)
        .limit(10);
      setSearchResults(data || []);
    } catch {
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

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

    if (!formData.sendPush && !formData.sendInApp) {
      toast.error('Select at least one notification type');
      return;
    }

    if (formData.targetType === 'specific' && !formData.specificUserId) {
      toast.error('Please select a user');
      return;
    }

    setSending(true);
    try {
      // Get target users based on selection
      let targetUsers: string[] = [];
      
      if (formData.targetType === 'specific') {
        targetUsers = [formData.specificUserId];
      } else if (formData.targetType === 'all') {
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
      } else if (formData.targetType === 'admins') {
        const { data: roles } = await supabase
          .from('user_roles')
          .select('user_id')
          .eq('role', 'admin');
        targetUsers = roles?.map(r => r.user_id) || [];
      }

      let inAppCount = 0;
      let pushSuccessCount = 0;
      let pushFailCount = 0;

      // Create in-app notifications
      if (formData.sendInApp) {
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
          inAppCount = notifications.length;
        }
      }

      // Send push notifications
      if (formData.sendPush) {
        for (const userId of targetUsers) {
          try {
            const { data, error } = await supabase.functions.invoke('send-push-notification', {
              body: {
                userId,
                title: formData.title,
                body: formData.message,
                type: formData.type,
              },
            });

            if (!error && data?.success && data.sent > 0) {
              pushSuccessCount++;
            } else if (data?.message === 'No subscriptions found') {
              // User has no push subscription, don't count as failure
            } else {
              pushFailCount++;
            }
          } catch {
            pushFailCount++;
          }
        }
      }

      // Build success message
      const messages: string[] = [];
      if (formData.sendInApp && inAppCount > 0) {
        messages.push(`${inAppCount} in-app`);
      }
      if (formData.sendPush && pushSuccessCount > 0) {
        messages.push(`${pushSuccessCount} push`);
      }
      
      if (messages.length > 0) {
        toast.success(`Sent: ${messages.join(', ')} notifications`);
      } else {
        toast.info('No notifications sent (users may not have push enabled)');
      }

      setShowSendDialog(false);
      setFormData({ title: '', message: '', type: 'task_status_changed', targetType: 'all', specificUserId: '', sendPush: true, sendInApp: true });
      setUserSearch('');
      setSearchResults([]);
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
          searchPlaceholder="Search notifications..."
          searchKeys={['title', 'message', 'type', 'user_id'] as any}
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
                    <SelectItem value="admins">Admins Only</SelectItem>
                    <SelectItem value="specific">Specific User</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {formData.targetType === 'specific' && (
                <div className="space-y-2">
                  <Label>Find User</Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      value={userSearch}
                      onChange={(e) => {
                        setUserSearch(e.target.value);
                        searchUsers(e.target.value);
                      }}
                      className="pl-9"
                      placeholder="Search by name or user ID..."
                    />
                  </div>
                  {searching && <p className="text-xs text-muted-foreground">Searching...</p>}
                  {searchResults.length > 0 && (
                    <div className="border rounded-md max-h-40 overflow-y-auto">
                      {searchResults.map((user) => (
                        <button
                          key={user.user_id}
                          type="button"
                          onClick={() => {
                            setFormData({ ...formData, specificUserId: user.user_id });
                            setUserSearch(`${user.first_name || ''} ${user.last_name || ''}`.trim() || user.user_id);
                            setSearchResults([]);
                          }}
                          className={`w-full px-3 py-2 text-left text-sm hover:bg-muted flex items-center justify-between ${
                            formData.specificUserId === user.user_id ? 'bg-muted' : ''
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-muted-foreground" />
                            <span>{user.first_name} {user.last_name}</span>
                          </div>
                          <Badge variant="secondary" className="text-xs">{user.role}</Badge>
                        </button>
                      ))}
                    </div>
                  )}
                  {formData.specificUserId && (
                    <p className="text-xs text-muted-foreground">
                      Selected: <span className="font-mono">{formData.specificUserId.slice(0, 8)}...</span>
                    </p>
                  )}
                </div>
              )}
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
              <div className="border rounded-lg p-4 space-y-3 bg-muted/30">
                <Label className="text-sm font-medium">Delivery Method</Label>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Bell className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">In-App Notification</span>
                  </div>
                  <Switch
                    checked={formData.sendInApp}
                    onCheckedChange={(checked) => setFormData({ ...formData, sendInApp: checked })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Smartphone className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">Push Notification</span>
                  </div>
                  <Switch
                    checked={formData.sendPush}
                    onCheckedChange={(checked) => setFormData({ ...formData, sendPush: checked })}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Push notifications are sent to users who have enabled them on their devices.
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowSendDialog(false)}>Cancel</Button>
              <Button onClick={handleSendNotification} disabled={sending}>
                {sending ? 'Sending...' : formData.targetType === 'specific' ? 'Send to User' : 'Send to All'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default NotificationsManagement;