import { useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import { useAdminTasks, useUpdateTaskStatus } from '@/hooks/useAdminTasks';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Eye, RefreshCw, Users, MapPin, Calendar, Clock, DollarSign, FileText, Image } from 'lucide-react';
import { format } from 'date-fns';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

const TasksManagement = () => {
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [viewTask, setViewTask] = useState<any>(null);
  const [newStatus, setNewStatus] = useState('');
  const [bidsModalTask, setBidsModalTask] = useState<any>(null);

  const { data: tasks, isLoading, refetch } = useAdminTasks({ 
    status: statusFilter 
  });
  const updateStatus = useUpdateTaskStatus();

  // Fetch bids for selected task (for bids modal or view modal)
  const { data: taskBids, isLoading: bidsLoading } = useQuery({
    queryKey: ['admin-task-bids', bidsModalTask?.id || viewTask?.id],
    queryFn: async () => {
      const taskId = bidsModalTask?.id || viewTask?.id;
      if (!taskId) return [];
      
      const { data: bids, error } = await supabase
        .from('bids')
        .select('*')
        .eq('task_id', taskId)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      if (!bids || bids.length === 0) return [];

      // Get tasker profiles
      const taskerIds = bids.map(b => b.tasker_id);
      const { data: profiles } = await supabase.rpc('get_public_profiles', {
        profile_user_ids: taskerIds
      });

      return bids.map(bid => ({
        ...bid,
        tasker: profiles?.find((p: any) => p.user_id === bid.tasker_id)
      }));
    },
    enabled: !!(bidsModalTask?.id || viewTask?.id),
  });

  // Fetch escrow for viewed task
  const { data: escrowData } = useQuery({
    queryKey: ['admin-task-escrow', viewTask?.id],
    queryFn: async () => {
      if (!viewTask?.id) return null;
      
      const { data, error } = await supabase
        .from('escrows')
        .select('*')
        .eq('ref_id', viewTask.id)
        .eq('ref_type', 'task')
        .maybeSingle();
      
      if (error) throw error;
      return data;
    },
    enabled: !!viewTask?.id,
  });

  const getStatusBadge = (status: string) => {
    const variants: Record<string, string> = {
      open: 'bg-blue-500 text-white',
      assigned_not_funded: 'bg-amber-500 text-white',
      assigned_funded: 'bg-indigo-500 text-white',
      assigned: 'bg-yellow-500 text-white',
      in_progress: 'bg-purple-500 text-white',
      in_escrow: 'bg-cyan-500 text-white',
      funded: 'bg-teal-500 text-white',
      completion_requested: 'bg-indigo-500 text-white',
      awaiting_review: 'bg-pink-500 text-white',
      completed: 'bg-green-500 text-white',
      cancelled: 'bg-red-500 text-white',
      cancelled_pending_refund: 'bg-red-500 text-white',
      disputed: 'bg-orange-500 text-white',
      escalated: 'bg-rose-500 text-white',
      amendment_requested: 'bg-amber-500 text-white',
    };
    return <Badge className={variants[status] || 'bg-muted'}>{status.replace(/_/g, ' ')}</Badge>;
  };

  const getEscrowStatusBadge = (status: string) => {
    const variants: Record<string, string> = {
      pending_deposit: 'bg-yellow-500 text-white',
      escrow_funded: 'bg-green-500 text-white',
      in_progress: 'bg-purple-500 text-white',
      started: 'bg-purple-500 text-white',
      releasable: 'bg-cyan-500 text-white',
      released: 'bg-green-500 text-white',
      refunded: 'bg-orange-500 text-white',
      disputed: 'bg-red-500 text-white',
    };
    return <Badge className={variants[status] || 'bg-muted'}>{status.replace(/_/g, ' ')}</Badge>;
  };

  const getBidStatusBadge = (status: string) => {
    const variants: Record<string, string> = {
      pending: 'bg-yellow-500 text-white',
      accepted: 'bg-green-500 text-white',
      rejected: 'bg-red-500 text-white',
      withdrawn: 'bg-muted text-muted-foreground',
    };
    return <Badge className={variants[status] || 'bg-muted'}>{status}</Badge>;
  };

  const handleUpdateStatus = () => {
    if (selectedTask && newStatus) {
      updateStatus.mutate({ taskId: selectedTask.id, status: newStatus }, {
        onSuccess: () => {
          setSelectedTask(null);
          setNewStatus('');
        }
      });
    }
  };

  const columns = [
    {
      key: 'title',
      header: 'Task',
      render: (task: any) => (
        <div className="max-w-xs">
          <p className="font-medium truncate">{task.title}</p>
          <p className="text-xs text-muted-foreground truncate">{task.description}</p>
        </div>
      ),
    },
    {
      key: 'client',
      header: 'Client',
      render: (task: any) => (
        <span className="text-sm">
          {task.client?.first_name} {task.client?.last_name}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (task: any) => getStatusBadge(task.status),
    },
    {
      key: 'budget',
      header: 'Budget',
      render: (task: any) => (
        <span className="font-medium">R{task.budget?.toLocaleString()}</span>
      ),
    },
    {
      key: 'bids',
      header: 'Bids',
      render: (task: any) => (
        <Button 
          variant="ghost" 
          size="sm" 
          className="gap-1.5 text-sm hover:bg-primary/10"
          onClick={() => setBidsModalTask(task)}
        >
          <Users className="h-3.5 w-3.5" />
          {task.bid_count || 0}
        </Button>
      ),
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (task: any) => (
        <span className="text-sm text-muted-foreground">
          {format(new Date(task.created_at), 'dd MMM yyyy')}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (task: any) => (
        <div className="flex gap-2">
          <Button size="sm" variant="ghost" onClick={() => setViewTask(task)}>
            <Eye className="h-4 w-4" />
          </Button>
          <Button size="sm" variant="outline" onClick={() => setSelectedTask(task)}>
            Change Status
          </Button>
        </div>
      ),
    },
  ];

  const acceptedBid = taskBids?.find((b: any) => b.status === 'accepted');

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Tasks Management</h1>
            <p className="text-muted-foreground">Manage all platform tasks</p>
          </div>
          <div className="flex items-center gap-2">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="open">Open</SelectItem>
                <SelectItem value="assigned_not_funded">Assigned (Not Funded)</SelectItem>
                <SelectItem value="assigned_funded">Assigned (Funded)</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="awaiting_review">Awaiting Review</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
                <SelectItem value="cancelled_pending_refund">Cancelled (Pending Refund)</SelectItem>
                <SelectItem value="disputed">Disputed</SelectItem>
                <SelectItem value="escalated">Escalated</SelectItem>
                <SelectItem value="amendment_requested">Amendment Requested</SelectItem>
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
          data={tasks || []}
          isLoading={isLoading}
          searchPlaceholder="Search tasks..."
          searchKeys={['title', 'description', 'client'] as any}
        />

        {/* View Task Details Modal */}
        <Dialog open={!!viewTask} onOpenChange={() => setViewTask(null)}>
          <DialogContent className="max-w-3xl max-h-[90vh]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-3">
                <span>Task Details</span>
                {viewTask && getStatusBadge(viewTask.status)}
              </DialogTitle>
            </DialogHeader>
            {viewTask && (
              <ScrollArea className="max-h-[70vh] pr-4">
                <div className="space-y-6">
                  {/* Basic Info */}
                  <div>
                    <h3 className="text-lg font-semibold">{viewTask.title}</h3>
                    <p className="text-sm text-muted-foreground mt-1">{viewTask.description}</p>
                  </div>

                  <Separator />

                  {/* Task Meta */}
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div className="flex items-center gap-2">
                      <DollarSign className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs text-muted-foreground">Budget</p>
                        <p className="font-semibold">R{viewTask.budget?.toLocaleString()}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs text-muted-foreground">Location</p>
                        <p className="font-medium">{viewTask.location || 'Remote'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs text-muted-foreground">Created</p>
                        <p className="font-medium">{format(new Date(viewTask.created_at), 'dd MMM yyyy')}</p>
                      </div>
                    </div>
                    {viewTask.specific_date && (
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-xs text-muted-foreground">Scheduled</p>
                          <p className="font-medium">{format(new Date(viewTask.specific_date), 'dd MMM yyyy')}</p>
                        </div>
                      </div>
                    )}
                    {viewTask.category_slug && (
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-xs text-muted-foreground">Category</p>
                          <p className="font-medium">{viewTask.category_slug.replace(/-/g, ' ')}</p>
                        </div>
                      </div>
                    )}
                    {viewTask.is_urgent && (
                      <Badge variant="destructive" className="text-xs px-1.5 py-0.5 h-auto">Urgent</Badge>
                    )}
                  </div>

                  <Separator />

                  {/* Client Info */}
                  <div>
                    <h4 className="text-sm font-semibold mb-3">Client</h4>
                    <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                      <Avatar className="h-10 w-10">
                        <AvatarImage src={viewTask.client?.avatar_url} />
                        <AvatarFallback>
                          {viewTask.client?.first_name?.[0]}{viewTask.client?.last_name?.[0]}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{viewTask.client?.first_name} {viewTask.client?.last_name}</p>
                        <p className="text-xs text-muted-foreground font-mono">{viewTask.client_id.slice(0, 8)}...</p>
                      </div>
                    </div>
                  </div>

                  {/* Escrow Info */}
                  {escrowData && (
                    <>
                      <Separator />
                      <div>
                        <h4 className="text-sm font-semibold mb-3">Escrow</h4>
                        <div className="p-3 bg-muted rounded-lg space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-sm">Status</span>
                            {getEscrowStatusBadge(escrowData.status)}
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm">Amount</span>
                            <span className="font-semibold">R{escrowData.amount?.toLocaleString()}</span>
                          </div>
                          {escrowData.provider_ref && (
                            <div className="flex items-center justify-between">
                              <span className="text-sm">TradeSafe Ref</span>
                              <span className="text-xs font-mono text-muted-foreground">{escrowData.provider_ref.slice(0, 16)}...</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </>
                  )}

                  {/* Accepted Tasker */}
                  {acceptedBid && (
                    <>
                      <Separator />
                      <div>
                        <h4 className="text-sm font-semibold mb-3">Assigned Tasker</h4>
                        <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                          <Avatar className="h-10 w-10">
                            <AvatarImage src={acceptedBid.tasker?.avatar_url} />
                            <AvatarFallback>
                              {acceptedBid.tasker?.first_name?.[0]}{acceptedBid.tasker?.last_name?.[0]}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1">
                            <p className="font-medium">{acceptedBid.tasker?.first_name} {acceptedBid.tasker?.last_name}</p>
                            <p className="text-xs text-muted-foreground">Accepted bid: R{acceptedBid.amount?.toLocaleString()}</p>
                          </div>
                          <Badge className="bg-green-500 text-white">Accepted</Badge>
                        </div>
                      </div>
                    </>
                  )}

                  {/* Attachments */}
                  {viewTask.attachments && viewTask.attachments.length > 0 && (
                    <>
                      <Separator />
                      <div>
                        <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                          <Image className="h-4 w-4" />
                          Attachments ({viewTask.attachments.length})
                        </h4>
                        <div className="grid grid-cols-3 gap-2">
                          {viewTask.attachments.slice(0, 6).map((url: string, i: number) => (
                            <a 
                              key={i} 
                              href={url} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="aspect-square rounded-lg overflow-hidden bg-muted hover:opacity-80 transition-opacity"
                            >
                              <img src={url} alt={`Attachment ${i + 1}`} className="w-full h-full object-cover" />
                            </a>
                          ))}
                        </div>
                      </div>
                    </>
                  )}

                  {/* All Bids */}
                  {taskBids && taskBids.length > 0 && (
                    <>
                      <Separator />
                      <div>
                        <h4 className="text-sm font-semibold mb-3">All Bids ({taskBids.length})</h4>
                        <div className="space-y-2">
                          {taskBids.map((bid: any) => (
                            <div 
                              key={bid.id} 
                              className="flex items-center gap-3 p-3 border rounded-lg"
                            >
                              <Avatar className="h-8 w-8">
                                <AvatarImage src={bid.tasker?.avatar_url} />
                                <AvatarFallback>
                                  {bid.tasker?.first_name?.[0]}{bid.tasker?.last_name?.[0]}
                                </AvatarFallback>
                              </Avatar>
                              <div className="flex-1">
                                <p className="text-sm font-medium">
                                  {bid.tasker?.first_name} {bid.tasker?.last_name}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  R{bid.amount?.toLocaleString()} • {bid.eta_days} days
                                </p>
                              </div>
                              {getBidStatusBadge(bid.status)}
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  )}

                  {/* IDs for debugging */}
                  <Separator />
                  <div className="text-xs text-muted-foreground space-y-1">
                    <p><strong>Task ID:</strong> <span className="font-mono">{viewTask.id}</span></p>
                    <p><strong>Client ID:</strong> <span className="font-mono">{viewTask.client_id}</span></p>
                    {viewTask.accepted_bid_id && (
                      <p><strong>Accepted Bid ID:</strong> <span className="font-mono">{viewTask.accepted_bid_id}</span></p>
                    )}
                  </div>
                </div>
              </ScrollArea>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setViewTask(null)}>Close</Button>
              <Button onClick={() => {
                setSelectedTask(viewTask);
                setViewTask(null);
              }}>
                Change Status
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Update Status Modal */}
        <Dialog open={!!selectedTask} onOpenChange={() => setSelectedTask(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Update Task Status</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div>
                <Label>Task</Label>
                <p className="text-sm text-muted-foreground">{selectedTask?.title}</p>
              </div>
              <div>
                <Label>Current Status</Label>
                <div className="mt-1">{selectedTask && getStatusBadge(selectedTask.status)}</div>
              </div>
              <div>
                <Label>New Status</Label>
                <Select value={newStatus} onValueChange={setNewStatus}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">Open</SelectItem>
                    <SelectItem value="assigned_not_funded">Assigned (Not Funded)</SelectItem>
                    <SelectItem value="assigned_funded">Assigned (Funded)</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="awaiting_review">Awaiting Review</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                    <SelectItem value="cancelled_pending_refund">Cancelled (Pending Refund)</SelectItem>
                    <SelectItem value="disputed">Disputed</SelectItem>
                    <SelectItem value="escalated">Escalated</SelectItem>
                    <SelectItem value="amendment_requested">Amendment Requested</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setSelectedTask(null)}>Cancel</Button>
              <Button onClick={handleUpdateStatus} disabled={updateStatus.isPending}>
                Update Status
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Bids Modal */}
        <Dialog open={!!bidsModalTask} onOpenChange={() => setBidsModalTask(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Bids for "{bidsModalTask?.title}"</DialogTitle>
            </DialogHeader>
            <div className="py-4">
              {bidsLoading ? (
                <div className="flex justify-center py-8">
                  <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : !taskBids || taskBids.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No bids received yet
                </div>
              ) : (
                <ScrollArea className="max-h-[400px]">
                  <div className="space-y-3">
                    {taskBids.map((bid: any) => (
                      <div 
                        key={bid.id} 
                        className="flex items-start gap-4 p-4 border rounded-lg bg-card"
                      >
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={bid.tasker?.avatar_url} />
                          <AvatarFallback>
                            {bid.tasker?.first_name?.[0]}{bid.tasker?.last_name?.[0]}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-medium">
                              {bid.tasker?.first_name} {bid.tasker?.last_name}
                            </p>
                            {getBidStatusBadge(bid.status)}
                          </div>
                          <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                            <span className="font-semibold text-foreground">
                              R{bid.amount?.toLocaleString()}
                            </span>
                            <span>{bid.eta_days} day{bid.eta_days !== 1 ? 's' : ''}</span>
                            <span>{format(new Date(bid.created_at), 'dd MMM yyyy')}</span>
                          </div>
                          {bid.message && (
                            <p className="mt-2 text-sm text-muted-foreground line-clamp-2">
                              {bid.message}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default TasksManagement;
