import { Card } from "@/components/ui/card";
import { TaskerMetrics, ClientMetrics } from "@/hooks/useWalletAnalytics";
import { CheckCircle2, ClipboardList, Activity, TrendingUp } from "lucide-react";

interface RoleMetricsProps {
  role: 'client' | 'tasker';
  taskerMetrics?: TaskerMetrics | null;
  clientMetrics?: ClientMetrics | null;
}

export const RoleMetrics = ({ role, taskerMetrics, clientMetrics }: RoleMetricsProps) => {
  if (role === 'tasker' && taskerMetrics) {
    return (
      <div className="space-y-3">
        <Card className="relative overflow-hidden p-5 shadow-card hover:shadow-elevated transition-all border-primary/10 group">
          <div className="absolute inset-0 bg-gradient-primary opacity-[0.02] group-hover:opacity-[0.05] transition-opacity" />
          <div className="relative flex items-center gap-4">
            <div className="p-3 rounded-xl bg-gradient-primary shadow-card shrink-0">
              <Activity className="h-6 w-6 text-primary-foreground" />
            </div>
            <div className="flex-1">
              <p className="text-xs font-medium text-muted-foreground mb-1 uppercase tracking-wide">Active Tasks</p>
              <p className="text-2xl font-bold text-foreground">{taskerMetrics.activeTasks}</p>
            </div>
          </div>
        </Card>

        <Card className="relative overflow-hidden p-5 shadow-card hover:shadow-elevated transition-all border-success/10 group">
          <div className="absolute inset-0 bg-gradient-to-br from-success/5 to-success/0 opacity-50 group-hover:opacity-100 transition-opacity" />
          <div className="relative flex items-center gap-4">
            <div className="p-3 rounded-xl bg-success/10 shadow-card shrink-0">
              <CheckCircle2 className="h-6 w-6 text-success" />
            </div>
            <div className="flex-1">
              <p className="text-xs font-medium text-muted-foreground mb-1 uppercase tracking-wide">Completed</p>
              <p className="text-2xl font-bold text-foreground">{taskerMetrics.completedTasks}</p>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  if (role === 'client' && clientMetrics) {
    return (
      <div className="space-y-3">
        <Card className="relative overflow-hidden p-5 shadow-card hover:shadow-elevated transition-all border-primary/10 group">
          <div className="absolute inset-0 bg-gradient-primary opacity-[0.02] group-hover:opacity-[0.05] transition-opacity" />
          <div className="relative flex items-center gap-4">
            <div className="p-3 rounded-xl bg-gradient-primary shadow-card shrink-0">
              <ClipboardList className="h-6 w-6 text-primary-foreground" />
            </div>
            <div className="flex-1">
              <p className="text-xs font-medium text-muted-foreground mb-1 uppercase tracking-wide">Tasks Posted</p>
              <p className="text-2xl font-bold text-foreground">{clientMetrics.tasksPosted}</p>
            </div>
          </div>
        </Card>

        <Card className="relative overflow-hidden p-5 shadow-card hover:shadow-elevated transition-all border-success/10 group">
          <div className="absolute inset-0 bg-gradient-to-br from-success/5 to-success/0 opacity-50 group-hover:opacity-100 transition-opacity" />
          <div className="relative flex items-center gap-4">
            <div className="p-3 rounded-xl bg-success/10 shadow-card shrink-0">
              <CheckCircle2 className="h-6 w-6 text-success" />
            </div>
            <div className="flex-1">
              <p className="text-xs font-medium text-muted-foreground mb-1 uppercase tracking-wide">Completed</p>
              <p className="text-2xl font-bold text-foreground">{clientMetrics.tasksCompleted}</p>
            </div>
          </div>
        </Card>

        <Card className="relative overflow-hidden p-5 shadow-card hover:shadow-elevated transition-all border-accent/10 group">
          <div className="absolute inset-0 bg-gradient-accent opacity-[0.02] group-hover:opacity-[0.05] transition-opacity" />
          <div className="relative flex items-center gap-4">
            <div className="p-3 rounded-xl bg-gradient-accent shadow-card shrink-0">
              <Activity className="h-6 w-6 text-accent-foreground" />
            </div>
            <div className="flex-1">
              <p className="text-xs font-medium text-muted-foreground mb-1 uppercase tracking-wide">Active Tasks</p>
              <p className="text-2xl font-bold text-foreground">{clientMetrics.activeTasks}</p>
            </div>
          </div>
        </Card>

        <Card className="relative overflow-hidden p-5 shadow-card hover:shadow-elevated transition-all border-warning/10 group">
          <div className="absolute inset-0 bg-gradient-to-br from-warning/5 to-warning/0 opacity-50 group-hover:opacity-100 transition-opacity" />
          <div className="relative flex items-center gap-4">
            <div className="p-3 rounded-xl bg-warning/10 shadow-card shrink-0">
              <TrendingUp className="h-6 w-6 text-warning" />
            </div>
            <div className="flex-1">
              <p className="text-xs font-medium text-muted-foreground mb-1 uppercase tracking-wide">Success Rate</p>
              <p className="text-2xl font-bold text-foreground">
                {clientMetrics.tasksPosted > 0
                  ? Math.round((clientMetrics.tasksCompleted / clientMetrics.tasksPosted) * 100)
                  : 0}%
              </p>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return null;
};
