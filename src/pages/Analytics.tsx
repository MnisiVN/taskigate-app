import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useWalletAnalytics } from "@/hooks/useWalletAnalytics";
import { Skeleton } from "@/components/ui/skeleton";
import { TrendingUp, CheckCircle, Clock, Target, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

const Analytics = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const role = profile?.role === 'tasker' ? 'tasker' : 'client';
  const { data: analytics, isLoading } = useWalletAnalytics(user?.id, role);

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-primary backdrop-blur-sm border-b border-primary-foreground/20 sticky top-0 z-10">
        <div className="flex items-center gap-3 p-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/profile')}
            className="shrink-0 h-9 w-9 text-primary-foreground hover:bg-primary-foreground/10"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-lg font-semibold text-primary-foreground">Analytics</h1>
        </div>
      </div>
      
      <main className="container mx-auto px-4 py-6 max-w-2xl">

        {profile?.role === 'tasker' && (
          <>
            {/* Earnings Overview */}
            <Card className="p-6 mb-6">
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-primary" />
                Earnings Overview
              </h2>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Last 7 Days</p>
                  {isLoading ? (
                    <Skeleton className="h-7 w-20" />
                  ) : (
                    <p className="text-xl font-bold text-foreground">
                      R {analytics?.earnings?.week?.toLocaleString('en-ZA', { minimumFractionDigits: 2 }) || '0.00'}
                    </p>
                  )}
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">This Month</p>
                  {isLoading ? (
                    <Skeleton className="h-7 w-20" />
                  ) : (
                    <p className="text-xl font-bold text-foreground">
                      R {analytics?.earnings?.month?.toLocaleString('en-ZA', { minimumFractionDigits: 2 }) || '0.00'}
                    </p>
                  )}
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">90 Days</p>
                  {isLoading ? (
                    <Skeleton className="h-7 w-20" />
                  ) : (
                    <p className="text-xl font-bold text-foreground">
                      R {analytics?.earnings?.ninetyDays?.toLocaleString('en-ZA', { minimumFractionDigits: 2 }) || '0.00'}
                    </p>
                  )}
                </div>
              </div>
            </Card>

            {/* Performance Metrics */}
            <Card className="p-6 mb-6">
              <h2 className="text-lg font-semibold mb-4">Performance Metrics</h2>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <CheckCircle className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium">Completed Tasks</p>
                      <p className="text-sm text-muted-foreground">Successfully finished</p>
                    </div>
                  </div>
                  {isLoading ? (
                    <Skeleton className="h-8 w-12" />
                  ) : (
                    <p className="text-2xl font-bold text-foreground">
                      {analytics?.taskerMetrics?.completedTasks || 0}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <Clock className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium">Active Tasks</p>
                      <p className="text-sm text-muted-foreground">Currently working on</p>
                    </div>
                  </div>
                  {isLoading ? (
                    <Skeleton className="h-8 w-12" />
                  ) : (
                    <p className="text-2xl font-bold text-foreground">
                      {analytics?.taskerMetrics?.activeTasks || 0}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <Target className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium">Completion Rate</p>
                      <p className="text-sm text-muted-foreground">Success percentage</p>
                    </div>
                  </div>
                  {isLoading ? (
                    <Skeleton className="h-8 w-16" />
                  ) : (
                    <p className="text-2xl font-bold text-foreground">
                      {analytics?.taskerMetrics?.completionRate?.toFixed(0) || 0}%
                    </p>
                  )}
                </div>
              </div>
            </Card>
          </>
        )}

        {profile?.role === 'client' && (
          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4">Your Activity</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Tasks Posted</p>
                  <p className="text-sm text-muted-foreground">Total tasks created</p>
                </div>
                {isLoading ? (
                  <Skeleton className="h-8 w-12" />
                ) : (
                  <p className="text-2xl font-bold text-foreground">
                    {analytics?.clientMetrics?.tasksPosted || 0}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Completed</p>
                  <p className="text-sm text-muted-foreground">Successfully finished</p>
                </div>
                {isLoading ? (
                  <Skeleton className="h-8 w-12" />
                ) : (
                  <p className="text-2xl font-bold text-foreground">
                    {analytics?.clientMetrics?.tasksCompleted || 0}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Active Tasks</p>
                  <p className="text-sm text-muted-foreground">Currently in progress</p>
                </div>
                {isLoading ? (
                  <Skeleton className="h-8 w-12" />
                ) : (
                  <p className="text-2xl font-bold text-foreground">
                    {analytics?.clientMetrics?.activeTasks || 0}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Total Spent</p>
                  <p className="text-sm text-muted-foreground">Last 90 days</p>
                </div>
                {isLoading ? (
                  <Skeleton className="h-8 w-24" />
                ) : (
                  <p className="text-2xl font-bold text-foreground">
                    R {analytics?.earnings?.ninetyDays?.toLocaleString('en-ZA', { minimumFractionDigits: 2 }) || '0.00'}
                  </p>
                )}
              </div>
            </div>
          </Card>
        )}
      </main>
    </div>
  );
};

export default Analytics;
