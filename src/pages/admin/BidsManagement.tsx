import { useState } from 'react';

import { AdminDataTable } from '@/components/admin/AdminDataTable';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Eye, RefreshCw, DollarSign, Calendar, Clock, FileText, ExternalLink } from 'lucide-react';
import { format } from 'date-fns';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Label } from '@/components/ui/label';
import type { Database } from '@/integrations/supabase/types';

const BidsManagement = () => {
  const [statusFilter, setStatusFilter] = useState('all');
  const [viewBid, setViewBid] = useState<any>(null);
  const [selectedBid, setSelectedBid] = useState<any>(null);
  const [newStatus, setNewStatus] = useState('');
  const queryClient = useQueryClient();

  // Fetch all bids with task and tasker info
  const { data: bids, isLoading, refetch } = useQuery({
    queryKey: ['admin-bids', statusFilter],
    queryFn: async () => {
      let query = supabase
        .from('bids')
        .select('*')
        .order('created_at', { ascending: false });

      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter as Database['public']['Enums']['bid_status']);
      }

      const { data, error } = await query;
      if (error) throw error;

      if (!data || data.length === 0) return [];

      // Get unique task IDs and tasker IDs
      const taskIds = [...new Set(data.map(b => b.task_id))];
      const taskerIds = [...new Set(data.map(b => b.tasker_id))];

      // Fetch tasks
      const { data: tasks } = await supabase
        .from('tasks')
        .select('id, title, description, status, budget, client_id, location')
        .in('id', taskIds);

      // Fetch tasker profiles
      const { data: profiles } = await supabase.rpc('get_public_profiles', {
        profile_user_ids: taskerIds
      });

      // Fetch client profiles for tasks
      const clientIds = tasks?.map(t => t.client_id) || [];
      const { data: clientProfiles } = await supabase.rpc('get_public_profiles', {
        profile_user_ids: clientIds
      });

      return data.map(bid => ({
        ...bid,
        task: tasks?.find(t => t.id === bid.task_id),
        tasker: profiles?.find((p: any) => p.user_id === bid.tasker_id),
        client: clientProfiles?.find((p: any) => p.user_id === tasks?.find(t => t.id === bid.task_id)?.client_id)
      }));
    },
  });

  // Update bid status mutation
  const updateBidStatus = useMutation({
    mutationFn: async ({ bidId, status }: { bidId: string; status: string }) => {
      const { error } = await supabase
        .from('bids')
        .update({ status: status as Database['public']['Enums']['bid_status'], updated_at: new Date().toISOString() })
        .eq('id', bidId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Offer status updated');
      queryClient.invalidateQueries({ queryKey: ['admin-bids'] });
      setSelectedBid(null);
      setNewStatus('');
    },
    onError: (error) => {
      toast.error('Failed to update offer status');
      console.error(error);
    }
  });

  const getBidStatusBadge = (status: string) => {
    const variants: Record<string, string> = {
      pending: 'bg-yellow-100 text-yellow-700',
      accepted: 'bg-green-100 text-green-700',
      rejected: 'bg-red-100 text-red-700',
      withdrawn: 'bg-muted text-muted-foreground',
    };
    return <Badge className={variants[status] || 'bg-muted'}>{status.charAt(0).toUpperCase() + status.slice(1)}</Badge>;
  };

  const getTaskStatusBadge = (status: string) => {
    const variants: Record<string, string> = {
      open: 'bg-blue-100 text-blue-700',
      assigned_not_funded: 'bg-amber-100 text-amber-700',
      assigned_funded: 'bg-indigo-100 text-indigo-700',
      in_progress: 'bg-purple-100 text-purple-700',
      completed: 'bg-green-100 text-green-700',
      cancelled: 'bg-red-100 text-red-700',
    };
    return <Badge className={variants[status] || 'bg-muted'}>{status.replace(/_/g, ' ')}</Badge>;
  };

  const handleUpdateStatus = () => {
    if (selectedBid && newStatus) {
      updateBidStatus.mutate({ bidId: selectedBid.id, status: newStatus });
    }
  };

  const columns = [
    {
      key: 'tasker',
      header: 'Tasker',
      render: (bid: any) => (
        <div className="flex items-center gap-2">
          <Avatar className="h-8 w-8">
            <AvatarImage src={bid.tasker?.avatar_url} />
            <AvatarFallback className="text-xs">
              {bid.tasker?.first_name?.[0]}{bid.tasker?.last_name?.[0]}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="text-sm font-medium">{bid.tasker?.first_name} {bid.tasker?.last_name}</p>
            <p className="text-xs text-muted-foreground">★ {bid.tasker?.rating?.toFixed(1) || 'N/A'}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'task',
      header: 'Task',
      render: (bid: any) => (
        <div className="flex items-center gap-2">
          <p className="font-medium truncate text-sm flex-1 min-w-0">{bid.task?.title}</p>
          <div className="shrink-0">{getTaskStatusBadge(bid.task?.status)}</div>
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Offer Amount',
      render: (bid: any) => (
        <div>
          <span className="font-semibold">R{bid.amount?.toLocaleString()}</span>
          <p className="text-xs text-muted-foreground">{bid.eta_days} day{bid.eta_days !== 1 ? 's' : ''}</p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (bid: any) => getBidStatusBadge(bid.status),
    },
    {
      key: 'created_at',
      header: 'Submitted',
      render: (bid: any) => (
        <span className="text-sm text-muted-foreground">
          {format(new Date(bid.created_at), 'dd MMM yyyy HH:mm')}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (bid: any) => (
        <div className="flex gap-2">
          <Button size="sm" variant="ghost" onClick={() => setViewBid(bid)}>
            <Eye className="h-4 w-4" />
          </Button>
          <Button size="sm" variant="outline" onClick={() => setSelectedBid(bid)}>
            Change Status
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Offers Management</h1>
            <p className="text-muted-foreground">Manage all platform offers</p>
          </div>
          <div className="flex items-center gap-2">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="accepted">Accepted</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
                <SelectItem value="withdrawn">Withdrawn</SelectItem>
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
          data={bids || []}
          isLoading={isLoading}
          searchPlaceholder="Search offers..."
          searchKeys={['tasker', 'task', 'message'] as any}
        />

        <Dialog open={!!viewBid} onOpenChange={() => setViewBid(null)}>
          <DialogContent className="max-w-2xl max-h-[90vh] w-full overflow-hidden">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-3">
                <span>Offer Details</span>
                {viewBid && getBidStatusBadge(viewBid.status)}
              </DialogTitle>
            </DialogHeader>
            {viewBid && (
              <ScrollArea className="max-h-[70vh]">
                <div className="space-y-6 pr-4 w-full max-w-full box-border">
                  {/* Offer Amount & ETA */}
                  <div className="grid grid-cols-[1fr_1fr] gap-3">
                    <div className="flex items-center gap-2 p-3 bg-muted rounded-lg overflow-hidden">
                      <DollarSign className="h-5 w-5 text-muted-foreground shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-muted-foreground">Offer Amount</p>
                        <p className="text-lg font-bold truncate">R{viewBid.amount?.toLocaleString()}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 p-3 bg-muted rounded-lg overflow-hidden">
                      <Clock className="h-5 w-5 text-muted-foreground shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-muted-foreground">Estimated Time</p>
                        <p className="text-lg font-bold truncate">{viewBid.eta_days} day{viewBid.eta_days !== 1 ? 's' : ''}</p>
                      </div>
                    </div>
                  </div>

                  {/* Message */}
                  {viewBid.message && (
                    <div className="min-w-0">
                      <h4 className="text-sm font-semibold mb-2">Message</h4>
                      <p className="text-sm text-muted-foreground p-3 bg-muted rounded-lg break-words whitespace-pre-wrap">{viewBid.message}</p>
                    </div>
                  )}

                  <Separator />

                  {/* Tasker Info */}
                  <div>
                    <h4 className="text-sm font-semibold mb-3">Tasker</h4>
                    <div className="flex items-center gap-3 p-3 bg-muted rounded-lg min-w-0">
                      <Avatar className="h-12 w-12 shrink-0">
                        <AvatarImage src={viewBid.tasker?.avatar_url} />
                        <AvatarFallback>
                          {viewBid.tasker?.first_name?.[0]}{viewBid.tasker?.last_name?.[0]}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{viewBid.tasker?.first_name} {viewBid.tasker?.last_name}</p>
                        <p className="text-sm text-muted-foreground truncate">★ {viewBid.tasker?.rating?.toFixed(1) || 'N/A'} ({viewBid.tasker?.total_reviews || 0} reviews)</p>
                        <p className="text-xs text-muted-foreground font-mono truncate">{viewBid.tasker_id.slice(0, 8)}...</p>
                      </div>
                    </div>
                  </div>

                  <Separator />

                  {/* Task Info */}
                  <div>
                    <h4 className="text-sm font-semibold mb-3">Task</h4>
                    <div className="p-3 bg-muted rounded-lg space-y-3 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-medium truncate flex-1 min-w-0">{viewBid.task?.title}</p>
                        <div className="shrink-0">{getTaskStatusBadge(viewBid.task?.status)}</div>
                      </div>
                      <p className="text-sm text-muted-foreground break-words whitespace-normal">{viewBid.task?.description}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                        <div className="min-w-0">
                          <p className="text-muted-foreground">Budget</p>
                          <p className="font-medium truncate">R{viewBid.task?.budget?.toLocaleString()}</p>
                        </div>
                        <div className="min-w-0">
                          <p className="text-muted-foreground">Location</p>
                          <p className="font-medium truncate">{viewBid.task?.location || 'Remote'}</p>
                        </div>
                      </div>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="w-full"
                        onClick={() => window.open(`/admin/tasks?task=${viewBid.task_id}`, '_blank')}
                      >
                        <ExternalLink className="h-4 w-4 mr-2" />
                        View Full Task
                      </Button>
                    </div>
                  </div>

                  {/* Client Info */}
                  {viewBid.client && (
                    <>
                      <Separator />
                      <div>
                        <h4 className="text-sm font-semibold mb-3">Client</h4>
                        <div className="flex items-center gap-3 p-3 bg-muted rounded-lg min-w-0">
                          <Avatar className="h-10 w-10 shrink-0">
                            <AvatarImage src={viewBid.client?.avatar_url} />
                            <AvatarFallback>
                              {viewBid.client?.first_name?.[0]}{viewBid.client?.last_name?.[0]}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="font-medium truncate">{viewBid.client?.first_name} {viewBid.client?.last_name}</p>
                            <p className="text-xs text-muted-foreground font-mono truncate">{viewBid.task?.client_id?.slice(0, 8)}...</p>
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                  {/* Attachments */}
                  {viewBid.attachments && viewBid.attachments.length > 0 && (
                    <>
                      <Separator />
                      <div>
                        <h4 className="text-sm font-semibold mb-3">
                          Attachments ({viewBid.attachments.length})
                        </h4>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {viewBid.attachments.map((url: string, i: number) => (
                            <a 
                              key={i} 
                              href={url} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="aspect-square rounded-lg overflow-hidden bg-muted hover:opacity-80 transition-opacity"
                            >
                              <img
                                src={url}
                                alt={`Attachment ${i + 1}`}
                                loading="lazy"
                                className="w-full h-full object-cover"
                              />
                            </a>
                          ))}
                        </div>
                      </div>
                    </>
                  )}

                  {/* Timestamps */}
                  <Separator />
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs text-muted-foreground">Created</p>
                        <p className="font-medium">{format(new Date(viewBid.created_at), 'dd MMM yyyy HH:mm')}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs text-muted-foreground">Updated</p>
                        <p className="font-medium">{format(new Date(viewBid.updated_at), 'dd MMM yyyy HH:mm')}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </ScrollArea>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setViewBid(null)}>Close</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Change Status Modal */}
        <Dialog open={!!selectedBid} onOpenChange={() => setSelectedBid(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Change Offer Status</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Current Status</Label>
                <div>{selectedBid && getBidStatusBadge(selectedBid.status)}</div>
              </div>
              <div className="space-y-2">
                <Label>New Status</Label>
                <Select value={newStatus} onValueChange={setNewStatus}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select new status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="accepted">Accepted</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                    <SelectItem value="withdrawn">Withdrawn</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setSelectedBid(null)}>Cancel</Button>
              <Button onClick={handleUpdateStatus} disabled={!newStatus || updateBidStatus.isPending}>
                {updateBidStatus.isPending ? 'Updating...' : 'Update Status'}
              </Button>
            </DialogFooter>
          </DialogContent>
      </Dialog>
    </div>
  );
};

export default BidsManagement;
