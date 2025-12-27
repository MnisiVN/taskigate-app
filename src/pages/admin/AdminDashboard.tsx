import { AdminLayout } from '@/components/admin/AdminLayout';
import { AdminStatCard } from '@/components/admin/AdminStatCard';
import { ReconciliationCard } from '@/components/admin/ReconciliationCard';
import { useAdminStats, useRecentActivity, useTaskTrends, useCategoryDistribution } from '@/hooks/useAdminStats';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Link } from 'react-router-dom';
import {
  Users,
  FileCheck,
  ClipboardList,
  Scale,
  AlertTriangle,
  Wallet,
  TrendingUp,
  Clock,
  CheckCircle2,
  ArrowRight,
  Activity,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { format } from 'date-fns';

const COLORS = ['hsl(var(--primary))', 'hsl(var(--secondary))', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899'];

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('en-ZA', {
    style: 'currency',
    currency: 'ZAR',
    minimumFractionDigits: 0,
  }).format(value);
};

const AdminDashboard = () => {
  const { data: stats, isLoading: statsLoading } = useAdminStats();
  const { data: activity, isLoading: activityLoading } = useRecentActivity();
  const { data: trends, isLoading: trendsLoading } = useTaskTrends(30);
  const { data: categories, isLoading: categoriesLoading } = useCategoryDistribution();

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold">Dashboard Overview</h1>
          <p className="text-muted-foreground">
            Welcome back! Here's what's happening with your platform.
          </p>
        </div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {statsLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <Card key={i}>
                <CardContent className="p-6">
                  <Skeleton className="h-4 w-24 mb-2" />
                  <Skeleton className="h-8 w-16" />
                </CardContent>
              </Card>
            ))
          ) : (
            <>
              <AdminStatCard
                title="Total Users"
                value={stats?.totalUsers || 0}
                icon={Users}
                description={`${stats?.totalClients || 0} clients, ${stats?.totalTaskers || 0} taskers`}
              />
              <AdminStatCard
                title="Escrow Value"
                value={formatCurrency(stats?.totalEscrowValue || 0)}
                icon={Wallet}
                description={`${stats?.pendingEscrows || 0} pending escrows`}
              />
              <AdminStatCard
                title="Open Disputes"
                value={stats?.openDisputes || 0}
                icon={Scale}
                iconClassName={stats?.openDisputes ? 'bg-red-500/10 text-red-500' : undefined}
              />
              <AdminStatCard
                title="Pending KYC"
                value={stats?.pendingKYC || 0}
                icon={FileCheck}
                iconClassName={stats?.pendingKYC ? 'bg-amber-500/10 text-amber-500' : undefined}
              />
            </>
          )}
        </div>

        {/* Second Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {statsLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <Card key={i}>
                <CardContent className="p-6">
                  <Skeleton className="h-4 w-24 mb-2" />
                  <Skeleton className="h-8 w-16" />
                </CardContent>
              </Card>
            ))
          ) : (
            <>
              <AdminStatCard
                title="Active Strikes"
                value={stats?.activeStrikes || 0}
                icon={AlertTriangle}
                iconClassName={stats?.activeStrikes ? 'bg-orange-500/10 text-orange-500' : undefined}
              />
              <AdminStatCard
                title="Open Tasks"
                value={stats?.openTasks || 0}
                icon={ClipboardList}
              />
              <AdminStatCard
                title="In Progress"
                value={stats?.inProgressTasks || 0}
                icon={Activity}
                iconClassName="bg-blue-500/10 text-blue-500"
              />
              <AdminStatCard
                title="Completed Tasks"
                value={stats?.completedTasks || 0}
                icon={CheckCircle2}
                iconClassName="bg-green-500/10 text-green-500"
              />
            </>
          )}
        </div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {statsLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <Card key={i}>
                <CardContent className="p-6">
                  <Skeleton className="h-4 w-24 mb-2" />
                  <Skeleton className="h-8 w-16" />
                </CardContent>
              </Card>
            ))
          ) : (
            <>
              <AdminStatCard
                title="Active Strikes"
                value={stats?.activeStrikes || 0}
                icon={AlertTriangle}
                iconClassName={stats?.activeStrikes ? 'bg-orange-500/10 text-orange-500' : undefined}
              />
              <AdminStatCard
                title="Open Tasks"
                value={stats?.openTasks || 0}
                icon={ClipboardList}
              />
              <AdminStatCard
                title="In Progress"
                value={stats?.inProgressTasks || 0}
                icon={Activity}
                iconClassName="bg-blue-500/10 text-blue-500"
              />
              <AdminStatCard
                title="Completed Tasks"
                value={stats?.completedTasks || 0}
                icon={CheckCircle2}
                iconClassName="bg-green-500/10 text-green-500"
              />
            </>
          )}
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Task Trends Chart */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Task Trends (Last 30 Days)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {trendsLoading ? (
                <Skeleton className="h-[300px] w-full" />
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={trends}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis
                      dataKey="date"
                      tickFormatter={(val) => format(new Date(val), 'MMM d')}
                      className="text-xs"
                    />
                    <YAxis className="text-xs" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px',
                      }}
                      labelFormatter={(val) => format(new Date(val), 'PPP')}
                    />
                    <Line
                      type="monotone"
                      dataKey="created"
                      stroke="hsl(var(--primary))"
                      strokeWidth={2}
                      dot={false}
                      name="Tasks Created"
                    />
                    <Line
                      type="monotone"
                      dataKey="completed"
                      stroke="#10b981"
                      strokeWidth={2}
                      dot={false}
                      name="Tasks Completed"
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Category Distribution */}
          <Card>
            <CardHeader>
              <CardTitle>Category Distribution</CardTitle>
              <CardDescription>Tasks by category</CardDescription>
            </CardHeader>
            <CardContent>
              {categoriesLoading ? (
                <Skeleton className="h-[300px] w-full" />
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={categories}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {categories?.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
              <div className="mt-4 space-y-2">
                {categories?.slice(0, 5).map((cat, i) => (
                  <div key={cat.name} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: COLORS[i % COLORS.length] }}
                      />
                      <span className="truncate max-w-[120px]">{cat.name}</span>
                    </div>
                    <span className="font-medium">{cat.value}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions & Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>Common admin tasks</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Link to="/admin/users/kyc">
                <Button variant="outline" className="w-full justify-between">
                  <span className="flex items-center gap-2">
                    <FileCheck className="h-4 w-4" />
                    Review Pending KYC
                  </span>
                  <Badge variant={stats?.pendingKYC ? 'default' : 'secondary'}>
                    {stats?.pendingKYC || 0}
                  </Badge>
                </Button>
              </Link>
              <Link to="/admin/tasks/disputes">
                <Button variant="outline" className="w-full justify-between">
                  <span className="flex items-center gap-2">
                    <Scale className="h-4 w-4" />
                    Resolve Disputes
                  </span>
                  <Badge variant={stats?.openDisputes ? 'destructive' : 'secondary'}>
                    {stats?.openDisputes || 0}
                  </Badge>
                </Button>
              </Link>
              <Link to="/admin/tasks/amendments">
                <Button variant="outline" className="w-full justify-between">
                  <span className="flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Review Amendments
                  </span>
                  <Badge variant={stats?.pendingAmendments ? 'default' : 'secondary'}>
                    {stats?.pendingAmendments || 0}
                  </Badge>
                </Button>
              </Link>
              <Link to="/admin/finance/escrows">
                <Button variant="outline" className="w-full justify-between">
                  <span className="flex items-center gap-2">
                    <Wallet className="h-4 w-4" />
                    Manage Escrows
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </CardContent>
          </Card>

          {/* Recent Activity */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>Latest platform events</CardDescription>
            </CardHeader>
            <CardContent>
              {activityLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : (
                <div className="space-y-3">
                  {activity?.recentTasks.slice(0, 3).map((task) => (
                    <div
                      key={task.id}
                      className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                    >
                      <div>
                        <p className="font-medium text-sm truncate max-w-[200px]">
                          {task.title}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(task.created_at), 'PPp')}
                        </p>
                      </div>
                      <Badge variant="outline">{task.status}</Badge>
                    </div>
                  ))}
                  {activity?.recentDisputes.slice(0, 2).map((dispute) => (
                    <div
                      key={dispute.id}
                      className="flex items-center justify-between p-3 rounded-lg bg-red-500/5 border border-red-500/20"
                    >
                      <div>
                        <p className="font-medium text-sm flex items-center gap-2">
                          <Scale className="h-3 w-3" />
                          New Dispute
                        </p>
                        <p className="text-xs text-muted-foreground truncate max-w-[200px]">
                          {dispute.reason}
                        </p>
                      </div>
                      <Badge variant="destructive">{dispute.status}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* TradeSafe Reconciliation */}
        <ReconciliationCard />
      </div>
    </AdminLayout>
  );
};

export default AdminDashboard;
