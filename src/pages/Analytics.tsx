import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useWalletAnalytics } from "@/hooks/useWalletAnalytics";
import { useLiveRating } from "@/hooks/useLiveRating";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { 
  TrendingUp, 
  CheckCircle, 
  Clock, 
  Target, 
  ArrowLeft, 
  Award,
  DollarSign,
  Zap
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { ResponsiveShell } from "@/components/layout/ResponsiveShell";

const Analytics = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const role = profile?.role === 'tasker' ? 'tasker' : 'client';
  const { data: analytics, isLoading } = useWalletAnalytics(user?.id, role);
  const { data: liveRating, isLoading: isRatingLoading } = useLiveRating(user?.id);

  return (
    <ResponsiveShell hideBottomNav>
      <div className="min-h-screen bg-background">
        {/* Mobile Header */}
        <div className="bg-background border-b border-border sticky top-0 z-10 lg:hidden">
          <div className="flex items-center gap-2 p-4">
            <Button
              variant="outline"
              size="icon"
              onClick={() => navigate(-1)}
              className="h-10 w-10 border-border bg-muted/20 text-foreground hover:bg-muted/40"
            >
              <ArrowLeft className="h-6 w-6" />
            </Button>
            <span className="text-base font-normal text-foreground">Analytics</span>
          </div>
        </div>

        {/* Desktop Header */}
        <div className="hidden lg:block border-b border-border bg-card px-6 py-4">
          <h1 className="text-2xl font-bold text-foreground">Analytics</h1>
          <p className="text-sm text-muted-foreground mt-1">Track your performance and earnings</p>
        </div>
        
        <main className="px-4 py-6 lg:px-6 lg:py-6">
          <div className="max-w-6xl mx-auto">
            {profile?.role === 'tasker' && (
              <div className="lg:grid lg:grid-cols-2 xl:grid-cols-3 lg:gap-6 space-y-4 lg:space-y-0">
                {/* Average Rating Card */}
                <Card className="p-6">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-muted-foreground mb-2">Average Rating</p>
                      {isLoading || isRatingLoading ? (
                        <Skeleton className="h-12 w-20 mb-2" />
                      ) : (
                        <p className="text-5xl font-bold text-foreground mb-2">
                          {liveRating?.rating?.toFixed(1) || '0.0'}
                        </p>
                      )}
                      <p className="text-sm text-muted-foreground">
                        Based on {liveRating?.totalReviews || 0} reviews
                      </p>
                    </div>
                    <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center">
                      <Award className="h-7 w-7 text-primary" />
                    </div>
                  </div>
                </Card>

                {/* Active Tasks Card */}
                <Card className="p-6">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-muted-foreground mb-2">Active Tasks</p>
                      {isLoading ? (
                        <Skeleton className="h-12 w-20 mb-2" />
                      ) : (
                        <p className="text-5xl font-bold text-foreground mb-2">
                          {analytics?.taskerMetrics?.activeTasks || 0}
                        </p>
                      )}
                      <p className="text-sm text-muted-foreground">Currently in progress</p>
                    </div>
                    <div className="h-14 w-14 rounded-full bg-muted flex items-center justify-center">
                      <Target className="h-7 w-7 text-muted-foreground" />
                    </div>
                  </div>
                </Card>

                {/* Response Time Card */}
                <Card className="p-6">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-muted-foreground mb-2">Response Time</p>
                      {isLoading ? (
                        <Skeleton className="h-12 w-24 mb-2" />
                      ) : (
                        <p className="text-5xl font-bold text-foreground mb-2">
                          2.5h
                        </p>
                      )}
                      <p className="text-sm text-muted-foreground">Average response time</p>
                    </div>
                    <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center">
                      <Clock className="h-7 w-7 text-primary" />
                    </div>
                  </div>
                </Card>

                {/* On-Time Delivery Card */}
                <Card className="p-6">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-muted-foreground mb-2">On-Time Delivery</p>
                      {isLoading ? (
                        <Skeleton className="h-12 w-24 mb-2" />
                      ) : (
                        <p className="text-5xl font-bold text-foreground mb-2">
                          92%
                        </p>
                      )}
                      <p className="text-sm text-muted-foreground">Tasks delivered on schedule</p>
                    </div>
                    <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center">
                      <TrendingUp className="h-7 w-7 text-primary" />
                    </div>
                  </div>
                </Card>

                {/* Completion Rate */}
                <Card className="p-6">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-muted-foreground mb-2">Completion Rate</p>
                      {isLoading ? (
                        <Skeleton className="h-12 w-24 mb-2" />
                      ) : (
                        <p className="text-5xl font-bold text-foreground mb-2">
                          {analytics?.taskerMetrics?.completedTasks > 0 
                            ? '100%' 
                            : '0.0%'}
                        </p>
                      )}
                      <p className="text-sm text-muted-foreground">
                        {analytics?.taskerMetrics?.completedTasks || 0} of {analytics?.taskerMetrics?.completedTasks || 0} tasks completed
                      </p>
                    </div>
                    <div className="h-14 w-14 rounded-full bg-muted flex items-center justify-center">
                      <CheckCircle className="h-7 w-7 text-muted-foreground" />
                    </div>
                  </div>
                </Card>

                {/* Total Earnings */}
                <Card className="p-6">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-muted-foreground mb-2">Total Earnings</p>
                      {isLoading ? (
                        <Skeleton className="h-12 w-24 mb-2" />
                      ) : (
                        <p className="text-5xl font-bold text-foreground mb-2">
                          R {analytics?.earnings?.month?.toLocaleString('en-ZA', { minimumFractionDigits: 0, maximumFractionDigits: 0 }) || '0'}
                        </p>
                      )}
                      <p className="text-sm text-muted-foreground">R0 this month</p>
                    </div>
                    <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center">
                      <DollarSign className="h-7 w-7 text-primary" />
                    </div>
                  </div>
                </Card>

                {/* This Month's Performance - Full width on desktop */}
                <Card className="p-6 lg:col-span-2 xl:col-span-3">
                  <h2 className="text-2xl font-bold mb-6">This Month's Performance</h2>
                  
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="bg-accent/30 rounded-lg p-6">
                      <p className="text-muted-foreground mb-2">Tasks Completed</p>
                      {isLoading ? (
                        <Skeleton className="h-10 w-16" />
                      ) : (
                        <p className="text-4xl font-bold text-foreground">
                          {analytics?.taskerMetrics?.completedTasks || 0}
                        </p>
                      )}
                    </div>

                    <div className="bg-accent/30 rounded-lg p-6">
                      <p className="text-muted-foreground mb-2">Earnings</p>
                      {isLoading ? (
                        <Skeleton className="h-10 w-24" />
                      ) : (
                        <p className="text-4xl font-bold text-foreground">
                          R {analytics?.earnings?.month?.toLocaleString('en-ZA', { minimumFractionDigits: 0, maximumFractionDigits: 0 }) || '0'}
                        </p>
                      )}
                    </div>
                  </div>
                </Card>

                {/* Performance Tips */}
                <Card className="p-6 lg:col-span-2 xl:col-span-2">
                  <h2 className="text-2xl font-bold mb-6">Performance Tips</h2>
                  
                  <div className="space-y-4">
                    <div className="flex items-start gap-3">
                      <div className="h-8 w-8 rounded-full bg-green-100 flex items-center justify-center shrink-0 mt-0.5">
                        <CheckCircle className="h-5 w-5 text-green-600" />
                      </div>
                      <p className="text-foreground">
                        Maintain a completion rate above 90% to build trust with clients
                      </p>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0 mt-0.5">
                        <Clock className="h-5 w-5 text-blue-600" />
                      </div>
                      <p className="text-foreground">
                        Respond to messages within 2 hours to improve your response time
                      </p>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="h-8 w-8 rounded-full bg-amber-100 flex items-center justify-center shrink-0 mt-0.5">
                        <Award className="h-5 w-5 text-amber-600" />
                      </div>
                      <p className="text-foreground">
                        Deliver quality work to maintain high ratings and attract more clients
                      </p>
                    </div>
                  </div>
                </Card>

                {/* Your Achievements */}
                <Card className="p-6 xl:col-span-1">
                  <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
                    <Award className="h-6 w-6 text-primary" />
                    Your Achievements
                  </h2>
                  
                  <div className="bg-blue-50 rounded-lg p-6">
                    <div className="flex items-start gap-4">
                      <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                        <Zap className="h-6 w-6 text-blue-600" />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-foreground mb-1">
                          Lightning Fast
                        </h3>
                        <p className="text-sm text-muted-foreground mb-3">
                          Response time under 4 hours
                        </p>
                        <Badge variant="secondary" className="bg-green-100 text-green-700">
                          2.5h avg
                        </Badge>
                      </div>
                    </div>
                  </div>
                </Card>
              </div>
            )}

            {/* Client View */}
            {profile?.role === 'client' && (
              <Card className="p-12 text-center">
                <p className="text-muted-foreground">Analytics are available for taskers only</p>
              </Card>
            )}
          </div>
        </main>
      </div>
    </ResponsiveShell>
  );
};

export default Analytics;