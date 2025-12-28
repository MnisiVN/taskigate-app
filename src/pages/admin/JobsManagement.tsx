import { useState } from "react";
import { format, formatDistanceToNow } from "date-fns";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { 
  Clock, 
  Play, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  RefreshCw,
  Zap,
  Database,
  Timer,
  Activity
} from "lucide-react";
import { 
  useJobRuns, 
  useLatestJobRuns, 
  useTriggerJob,
  SCHEDULED_JOBS,
  DATABASE_TRIGGERS,
  type JobRun 
} from "@/hooks/useAdminJobs";

const JobsManagement = () => {
  const [selectedJob, setSelectedJob] = useState<string>("all");
  const { data: jobRuns, isLoading: runsLoading, refetch } = useJobRuns(
    selectedJob === "all" ? undefined : selectedJob
  );
  const { data: latestRuns, isLoading: latestLoading } = useLatestJobRuns();
  const triggerJob = useTriggerJob();

  const handleTriggerJob = async (functionName: string, displayName: string) => {
    try {
      await triggerJob.mutateAsync(functionName);
      toast.success(`${displayName} triggered successfully`);
      refetch();
    } catch (error) {
      toast.error(`Failed to trigger ${displayName}`);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'running':
        return <Badge className="bg-blue-500/20 text-blue-600 border-blue-500/30"><RefreshCw className="h-3 w-3 mr-1 animate-spin" />Running</Badge>;
      case 'completed':
        return <Badge className="bg-emerald-500/20 text-emerald-600 border-emerald-500/30"><CheckCircle2 className="h-3 w-3 mr-1" />Completed</Badge>;
      case 'completed_with_errors':
        return <Badge className="bg-amber-500/20 text-amber-600 border-amber-500/30"><AlertTriangle className="h-3 w-3 mr-1" />Partial</Badge>;
      case 'failed':
        return <Badge className="bg-rose-500/20 text-rose-600 border-rose-500/30"><XCircle className="h-3 w-3 mr-1" />Failed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const formatDuration = (startedAt: string, completedAt: string | null) => {
    if (!completedAt) return '-';
    const start = new Date(startedAt).getTime();
    const end = new Date(completedAt).getTime();
    const durationMs = end - start;
    
    if (durationMs < 1000) return `${durationMs}ms`;
    if (durationMs < 60000) return `${(durationMs / 1000).toFixed(1)}s`;
    return `${Math.floor(durationMs / 60000)}m ${Math.round((durationMs % 60000) / 1000)}s`;
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Scheduled Jobs</h1>
            <p className="text-muted-foreground">Monitor and manage background tasks</p>
          </div>
          <Button variant="outline" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>

        <Tabs defaultValue="jobs" className="space-y-6">
          <TabsList>
            <TabsTrigger value="jobs" className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Scheduled Jobs
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center gap-2">
              <Activity className="h-4 w-4" />
              Run History
            </TabsTrigger>
            <TabsTrigger value="triggers" className="flex items-center gap-2">
              <Zap className="h-4 w-4" />
              Database Triggers
            </TabsTrigger>
          </TabsList>

          {/* Scheduled Jobs Tab */}
          <TabsContent value="jobs" className="space-y-4">
            {latestLoading ? (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((i) => (
                  <Card key={i}>
                    <CardHeader>
                      <Skeleton className="h-5 w-48" />
                      <Skeleton className="h-4 w-64 mt-2" />
                    </CardHeader>
                    <CardContent>
                      <Skeleton className="h-20 w-full" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {SCHEDULED_JOBS.map((job) => {
                  const lastRun = latestRuns?.[job.name];
                  return (
                    <Card key={job.name} className="relative overflow-hidden">
                      <div className={`absolute top-0 left-0 right-0 h-1 ${job.isActive ? 'bg-emerald-500' : 'bg-muted'}`} />
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between">
                          <div>
                            <CardTitle className="text-base">{job.displayName}</CardTitle>
                            <CardDescription className="mt-1">{job.description}</CardDescription>
                          </div>
                          <Badge variant={job.isActive ? "default" : "secondary"} className="shrink-0">
                            {job.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Timer className="h-4 w-4" />
                          <span>{job.scheduleReadable}</span>
                          <span className="text-xs font-mono">({job.schedule})</span>
                        </div>

                        {lastRun && (
                          <div className="space-y-2 p-3 rounded-lg bg-muted/50">
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-muted-foreground">Last run:</span>
                              <span>{formatDistanceToNow(new Date(lastRun.started_at), { addSuffix: true })}</span>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-muted-foreground">Status:</span>
                              {getStatusBadge(lastRun.status)}
                            </div>
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-muted-foreground">Processed:</span>
                              <span className="font-medium">{lastRun.items_processed} items</span>
                            </div>
                            {lastRun.errors_count > 0 && (
                              <div className="flex items-center justify-between text-sm">
                                <span className="text-muted-foreground">Errors:</span>
                                <span className="text-rose-600 font-medium">{lastRun.errors_count}</span>
                              </div>
                            )}
                          </div>
                        )}

                        {!lastRun && (
                          <div className="p-3 rounded-lg bg-muted/50 text-center text-sm text-muted-foreground">
                            No runs recorded yet
                          </div>
                        )}

                        <Button 
                          className="w-full" 
                          variant="outline"
                          onClick={() => handleTriggerJob(job.functionName, job.displayName)}
                          disabled={triggerJob.isPending}
                        >
                          <Play className="h-4 w-4 mr-2" />
                          Run Now
                        </Button>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* Run History Tab */}
          <TabsContent value="history" className="space-y-4">
            <Card>
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle>Job Run History</CardTitle>
                  <Select value={selectedJob} onValueChange={setSelectedJob}>
                    <SelectTrigger className="w-[250px]">
                      <SelectValue placeholder="Filter by job" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Jobs</SelectItem>
                      {SCHEDULED_JOBS.map((job) => (
                        <SelectItem key={job.name} value={job.name}>
                          {job.displayName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent>
                {runsLoading ? (
                  <div className="space-y-3">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <Skeleton key={i} className="h-12 w-full" />
                    ))}
                  </div>
                ) : !jobRuns?.length ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No job runs found
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Job</TableHead>
                        <TableHead>Started</TableHead>
                        <TableHead>Duration</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Processed</TableHead>
                        <TableHead className="text-right">Errors</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {jobRuns.map((run) => {
                        const job = SCHEDULED_JOBS.find(j => j.name === run.job_name);
                        return (
                          <TableRow key={run.id}>
                            <TableCell className="font-medium">
                              {job?.displayName || run.job_name}
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-col">
                                <span>{format(new Date(run.started_at), 'MMM d, yyyy')}</span>
                                <span className="text-xs text-muted-foreground">
                                  {format(new Date(run.started_at), 'HH:mm:ss')}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell>
                              {formatDuration(run.started_at, run.completed_at)}
                            </TableCell>
                            <TableCell>
                              {getStatusBadge(run.status)}
                            </TableCell>
                            <TableCell className="text-right font-medium">
                              {run.items_processed}
                            </TableCell>
                            <TableCell className="text-right">
                              {run.errors_count > 0 ? (
                                <span className="text-rose-600 font-medium">{run.errors_count}</span>
                              ) : (
                                <span className="text-muted-foreground">0</span>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Database Triggers Tab */}
          <TabsContent value="triggers" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Database className="h-5 w-5" />
                  Database Triggers
                </CardTitle>
                <CardDescription>
                  Automated database functions that run on specific events. These cannot be manually triggered.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Trigger Name</TableHead>
                      <TableHead>Table</TableHead>
                      <TableHead>Event</TableHead>
                      <TableHead>Description</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {DATABASE_TRIGGERS.map((trigger) => (
                      <TableRow key={trigger.name}>
                        <TableCell className="font-mono text-sm">{trigger.name}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{trigger.table}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">{trigger.event}</Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {trigger.description}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
};

export default JobsManagement;
