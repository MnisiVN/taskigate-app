import { useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import { useAdminTasks, useUpdateTaskStatus } from '@/hooks/useAdminTasks';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Search, Eye, RefreshCw } from 'lucide-react';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';

const TasksManagement = () => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [newStatus, setNewStatus] = useState('');

  const { data: tasks, isLoading, refetch } = useAdminTasks({ 
    search, 
    status: statusFilter 
  });
  const updateStatus = useUpdateTaskStatus();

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
        <span className="text-sm">{task.bids?.[0]?.count || 0}</span>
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
          <Button variant="outline" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>

        <div className="flex gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search tasks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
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
        </div>

        <AdminDataTable
          columns={columns}
          data={tasks || []}
          isLoading={isLoading}
        />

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
      </div>
    </AdminLayout>
  );
};

export default TasksManagement;
