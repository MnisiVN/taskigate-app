import { Card } from "@/components/ui/card";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { TrendingUp, Clock, CheckCircle2, DollarSign, Target, Award, Zap, Flame, TrendingDown, Trophy } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { format, subDays, subMonths, startOfMonth, endOfMonth } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { useLiveRating } from "@/hooks/useLiveRating";
interface PerformanceMetrics {
  completionRate: number;
  averageResponseTime: number; // in hours
  totalEarnings: number;
  monthlyEarnings: number;
  totalTasksCompleted: number;
  monthlyTasksCompleted: number;
  activeTasksCount: number;
  averageRating: number;
  onTimeDeliveryRate: number;
}

export const PerformanceDashboardTab = () => {
  const [metrics, setMetrics] = useState<PerformanceMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<"client" | "tasker" | "admin">("client");
  const [userId, setUserId] = useState<string | null>(null);
  const { data: liveRating } = useLiveRating(userId);

  useEffect(() => {
    loadMetrics();
  }, []);

  const loadMetrics = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      // Store user ID for live rating hook
      setUserId(session.user.id);

      // Get user role
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("user_id", session.user.id)
        .single();

      setRole(profile?.role || "client");

      // Get all tasks
      const { data: allTasks } = await supabase
        .from("tasks")
        .select("*, bids!inner(tasker_id)")
        .or(
          profile?.role === "tasker"
            ? `bids.tasker_id.eq.${session.user.id}`
            : `client_id.eq.${session.user.id}`
        );

      // Get completed tasks
      const completedTasks = allTasks?.filter((t) => t.status === "completed") || [];
      const activeTasks = allTasks?.filter((t) =>
        ["assigned", "in_progress", "funded", "completion_requested"].includes(t.status)
      ) || [];

      // Calculate completion rate
      const totalTasks = allTasks?.length || 0;
      const completionRate = totalTasks > 0 ? (completedTasks.length / totalTasks) * 100 : 0;

      // Get this month's tasks
      const monthStart = startOfMonth(new Date());
      const monthEnd = endOfMonth(new Date());
      const monthlyCompleted = completedTasks.filter((t) => {
        const completedDate = new Date(t.updated_at);
        return completedDate >= monthStart && completedDate <= monthEnd;
      });

      // Calculate earnings from wallet_ledger
      const { data: ledgerEntries } = await supabase
        .from("wallet_ledger")
        .select("amount, created_at, wallets!inner(user_id)")
        .eq("wallets.user_id", session.user.id)
        .eq("type", "release");

      const totalEarnings = ledgerEntries?.reduce((sum, entry) => sum + Number(entry.amount), 0) || 0;
      const monthlyEarnings = ledgerEntries
        ?.filter((entry) => {
          const date = new Date(entry.created_at);
          return date >= monthStart && date <= monthEnd;
        })
        .reduce((sum, entry) => sum + Number(entry.amount), 0) || 0;

      // Calculate average response time (mock data for now)
      const averageResponseTime = 2.5; // hours

      // Calculate on-time delivery rate (mock for now)
      const onTimeDeliveryRate = 92;

      setMetrics({
        completionRate,
        averageResponseTime,
        totalEarnings,
        monthlyEarnings,
        totalTasksCompleted: completedTasks.length,
        monthlyTasksCompleted: monthlyCompleted.length,
        activeTasksCount: activeTasks.length,
        averageRating: 0, // Will be replaced by live rating
        onTimeDeliveryRate,
      });
    } catch (error) {
      console.error("Error loading metrics:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-6 md:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i} className="p-6">
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-8 w-8 rounded-md" />
                </div>
                <Skeleton className="h-8 w-32" />
                <Skeleton className="h-3 w-full" />
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (!metrics) return null;

  const statCards = [
    {
      title: "Completion Rate",
      value: `${metrics.completionRate.toFixed(1)}%`,
      icon: CheckCircle2,
      trend: metrics.completionRate >= 80 ? "positive" : "neutral",
      description: `${metrics.totalTasksCompleted} of ${metrics.totalTasksCompleted + metrics.activeTasksCount} tasks completed`,
    },
    {
      title: role === "tasker" ? "Total Earnings" : "Total Spent",
      value: new Intl.NumberFormat("en-ZA", {
        style: "currency",
        currency: "ZAR",
        minimumFractionDigits: 0,
      }).format(metrics.totalEarnings),
      icon: DollarSign,
      trend: "positive",
      description: `R${metrics.monthlyEarnings.toFixed(0)} this month`,
    },
    {
      title: "Average Rating",
      value: liveRating && liveRating.totalReviews > 0 ? liveRating.rating.toFixed(1) : "N/A",
      icon: Award,
      trend: (liveRating?.rating ?? 0) >= 4.5 ? "positive" : "neutral",
      description: liveRating && liveRating.totalReviews > 0 ? `${liveRating.totalReviews} reviews` : "No reviews yet",
    },
    {
      title: "Active Tasks",
      value: metrics.activeTasksCount.toString(),
      icon: Target,
      trend: "neutral",
      description: "Currently in progress",
    },
    {
      title: "Response Time",
      value: `${metrics.averageResponseTime.toFixed(1)}h`,
      icon: Clock,
      trend: metrics.averageResponseTime <= 4 ? "positive" : "neutral",
      description: "Average response time",
    },
    {
      title: "On-Time Delivery",
      value: `${metrics.onTimeDeliveryRate}%`,
      icon: TrendingUp,
      trend: metrics.onTimeDeliveryRate >= 90 ? "positive" : "neutral",
      description: "Tasks delivered on schedule",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Achievement Leaderboard */}
      <Card className="p-6 bg-gradient-to-br from-primary/5 via-background to-background border-primary/20">
        <div className="flex items-center gap-2 mb-6">
          <Trophy className="h-5 w-5 text-primary" />
          <h2 className="text-xl font-semibold">Your Achievements</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {/* Response Time Achievement */}
          {metrics.averageResponseTime <= 4 && (
            <div className="flex items-start gap-3 p-4 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950/20 dark:to-blue-900/10 rounded-lg border border-blue-200/50 dark:border-blue-800/30">
              <div className="p-2 bg-blue-500/10 rounded-lg">
                <Zap className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <h3 className="font-semibold text-sm mb-1">Lightning Fast</h3>
                <p className="text-xs text-muted-foreground">Response time under 4 hours</p>
                <Badge variant="secondary" className="mt-2 text-xs">
                  {metrics.averageResponseTime.toFixed(1)}h avg
                </Badge>
              </div>
            </div>
          )}

          {/* Win Rate Achievement */}
          {((metrics.totalTasksCompleted + metrics.activeTasksCount) / Math.max(1, metrics.totalTasksCompleted + metrics.activeTasksCount + 10)) * 100 >= 30 && (
            <div className="flex items-start gap-3 p-4 bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950/20 dark:to-green-900/10 rounded-lg border border-green-200/50 dark:border-green-800/30">
              <div className="p-2 bg-green-500/10 rounded-lg">
                <Target className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <h3 className="font-semibold text-sm mb-1">High Win Rate</h3>
                <p className="text-xs text-muted-foreground">Excellent bid acceptance</p>
                <Badge variant="secondary" className="mt-2 text-xs">
                  30%+ win rate
                </Badge>
              </div>
            </div>
          )}

          {/* Reliable Tasker Achievement */}
          {metrics.averageRating >= 4.8 && metrics.totalTasksCompleted >= 5 && (
            <div className="flex items-start gap-3 p-4 bg-gradient-to-br from-yellow-50 to-yellow-100 dark:from-yellow-950/20 dark:to-yellow-900/10 rounded-lg border border-yellow-200/50 dark:border-yellow-800/30">
              <div className="p-2 bg-yellow-500/10 rounded-lg">
                <Award className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
              </div>
              <div>
                <h3 className="font-semibold text-sm mb-1">Reliable Tasker</h3>
                <p className="text-xs text-muted-foreground">Consistently high ratings</p>
                <Badge variant="secondary" className="mt-2 text-xs">
                  {metrics.averageRating.toFixed(1)} ⭐
                </Badge>
              </div>
            </div>
          )}

          {/* Top Performer Achievement */}
          {metrics.onTimeDeliveryRate >= 90 && metrics.totalTasksCompleted >= 10 && (
            <div className="flex items-start gap-3 p-4 bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950/20 dark:to-purple-900/10 rounded-lg border border-purple-200/50 dark:border-purple-800/30">
              <div className="p-2 bg-purple-500/10 rounded-lg">
                <TrendingUp className="h-5 w-5 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <h3 className="font-semibold text-sm mb-1">Top Performer</h3>
                <p className="text-xs text-muted-foreground">Excellent delivery rate</p>
                <Badge variant="secondary" className="mt-2 text-xs">
                  {metrics.onTimeDeliveryRate}% on-time
                </Badge>
              </div>
            </div>
          )}
        </div>

        {/* Completion Streak */}
        {metrics.monthlyTasksCompleted >= 3 && (
          <div className="mt-4 p-4 bg-gradient-to-br from-orange-50 to-red-100 dark:from-orange-950/20 dark:to-red-900/10 rounded-lg border border-orange-200/50 dark:border-orange-800/30">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-orange-500/10 rounded-lg">
                <Flame className="h-6 w-6 text-orange-600 dark:text-orange-400" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold mb-1">🔥 {metrics.monthlyTasksCompleted} Task Streak!</h3>
                <p className="text-xs text-muted-foreground">
                  You've completed {metrics.monthlyTasksCompleted} tasks this month - keep it up!
                </p>
              </div>
            </div>
          </div>
        )}
      </Card>

      {/* Key Performance Indicators */}
      <div className="grid gap-6 md:grid-cols-3">
        {statCards.map((stat) => (
          <Card key={stat.title} className="p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <p className="text-sm text-muted-foreground mb-1">{stat.title}</p>
                <p className="text-3xl font-bold mb-2">{stat.value}</p>
                <p className="text-xs text-muted-foreground">{stat.description}</p>
              </div>
              <div
                className={`p-3 rounded-lg ${
                  stat.trend === "positive"
                    ? "bg-green-100 dark:bg-green-900/20"
                    : "bg-muted"
                }`}
              >
                <stat.icon
                  className={`h-5 w-5 ${
                    stat.trend === "positive"
                      ? "text-green-600 dark:text-green-400"
                      : "text-muted-foreground"
                  }`}
                />
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Monthly Performance */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-6">This Month's Performance</h2>
        <div className="grid gap-6 md:grid-cols-2">
          <div className="p-4 bg-gradient-to-br from-muted/30 to-muted/10 border border-border/50 rounded-lg">
            <p className="text-sm text-muted-foreground mb-2">Tasks Completed</p>
            <p className="text-2xl font-bold">{metrics.monthlyTasksCompleted}</p>
          </div>
          <div className="p-4 bg-gradient-to-br from-muted/30 to-muted/10 border border-border/50 rounded-lg">
            <p className="text-sm text-muted-foreground mb-2">
              {role === "tasker" ? "Earnings" : "Spending"}
            </p>
            <p className="text-2xl font-bold">
              {new Intl.NumberFormat("en-ZA", {
                style: "currency",
                currency: "ZAR",
                minimumFractionDigits: 0,
              }).format(metrics.monthlyEarnings)}
            </p>
          </div>
        </div>
      </Card>

      {/* Performance Tips */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">Performance Tips</h2>
        <ul className="space-y-3 text-sm">
          <li className="flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
            <span>
              Maintain a completion rate above 90% to build trust with clients
            </span>
          </li>
          <li className="flex items-start gap-3">
            <Clock className="h-5 w-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
            <span>
              Respond to messages within 2 hours to improve your response time
            </span>
          </li>
          <li className="flex items-start gap-3">
            <Award className="h-5 w-5 text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5" />
            <span>
              Deliver quality work to maintain high ratings and attract more clients
            </span>
          </li>
        </ul>
      </Card>
    </div>
  );
};
