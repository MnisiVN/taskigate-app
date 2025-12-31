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
import { Eye, RefreshCw, Users } from 'lucide-react';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

const TasksManagement = () => {
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [newStatus, setNewStatus] = useState('');
  const [bidsModalTask, setBidsModalTask] = useState<any>(null);

  const { data: tasks, isLoading, refetch } = useAdminTasks({ 
    status: statusFilter 
  });
  const updateStatus = useUpdateTaskStatus();

  // Fetch bids for selected task
  const { data: taskBids, isLoading: bidsLoading } = useQuery({
    queryKey: ['admin-task-bids', bidsModalTask?.id],
    queryFn: async () => {
      if (!bidsModalTask?.id) return [];
      
      const { data: bids, error } = await supabase
        .from('bids')
        .select('*')
        .eq('task_id', bidsModalTask.id)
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
    enabled: !!bidsModalTask?.id,
  });

  const getStatusBadge = (status: string) => {
    const variants: Record<string, string> = {
      open: 'bg-blue-500/20 text-blue-500',
      assigned: 'bg-yellow-500/20 text-yellow-500',
      in_progress: 'bg-purple-500/20 text-purple-500',
      completed: 'bg-green-500/20 text-green-500',
      cancelled: 'bg-red-500/20 text-red-500',
      disputed: 'bg-orange-500/20 text-orange-500',
    };
    return <Badge className={variants[status] || 'bg-muted'}>{status.replace('_', ' ')}</Badge>;
  };

  const getBidStatusBadge = (status: string) => {
    const variants: Record<string, string> = {
      pending: 'bg-yellow-500/20 text-yellow-500',
      accepted: 'bg-green-500/20 text-green-500',
      rejected: 'bg-red-500/20 text-red-500',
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
          <Link to={`/tasks/${task.id}`}>
            <Button size="sm" variant="ghost">
              <Eye className="h-4 w-4" />
            </Button>
          </Link>
          <Button size="sm" variant="outline" onClick={() => setSelectedTask(task)}>
            Change Status
          </Button>
        </div>
      ),
    },
  ];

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
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="open">Open</SelectItem>
                <SelectItem value="assigned">Assigned</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
                <SelectItem value="disputed">Disputed</SelectItem>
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
                    <SelectItem value="assigned">Assigned</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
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
                        <Link to={`/tasks/${bid.task_id}/bids/${bid.id}`}>
                          <Button size="sm" variant="outline">
                            <Eye className="h-4 w-4" />
                          </Button>
                        </Link>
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
