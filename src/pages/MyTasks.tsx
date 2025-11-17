import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { BottomNav } from "@/components/BottomNav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Search, Plus, Clock, ClipboardList, CheckCircle2, AlertTriangle, CheckCheck } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useMyTasks } from "@/hooks/useMyTasks";
import { TaskStatusBadge } from "@/components/task/TaskStatusBadge";
import { formatDistanceToNow } from "date-fns";

type TabKey = "review_bids" | "awaiting_review" | "disputed" | "completed";

interface TabConfig {
  key: TabKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const tabs: TabConfig[] = [
  { key: "review_bids", label: "Review Bids", icon: ClipboardList },
  { key: "awaiting_review", label: "Awaiting Review", icon: Clock },
  { key: "disputed", label: "Disputed", icon: AlertTriangle },
  { key: "completed", label: "Completed", icon: CheckCheck },
];

export default function MyTasks() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { data: tasksData, isLoading } = useMyTasks(user?.id);
  const [activeTab, setActiveTab] = useState<TabKey | "all">("all");

  const getFilteredTasks = () => {
    if (!tasksData) return [];
    
    switch (activeTab) {
      case "all":
        return tasksData.posted || [];
      case "review_bids":
        return tasksData.clientReviewBids || [];
      case "awaiting_review":
        return tasksData.clientApproveCompletion || [];
      case "completed":
        return tasksData.clientCompleted || [];
      case "disputed":
        return tasksData.clientDisputed || [];
      default:
        return [];
    }
  };

  const filteredTasks = getFilteredTasks();

  const getTaskCount = (tabKey: TabKey | "all") => {
    if (!tasksData) return 0;
    
    switch (tabKey) {
      case "all":
        return tasksData.posted?.length || 0;
      case "review_bids":
        return tasksData.clientReviewBids?.length || 0;
      case "awaiting_review":
        return tasksData.clientApproveCompletion?.length || 0;
      case "completed":
        return tasksData.clientCompleted?.length || 0;
      case "disputed":
        return tasksData.clientDisputed?.length || 0;
      default:
        return 0;
    }
  };


  const getTaskerInfo = (task: any) => {
    if (!task.accepted_bid_id || !task.bids) return null;
    
    const acceptedBid = task.bids.find((bid: any) => bid.id === task.accepted_bid_id);
    if (!acceptedBid) return null;

    return {
      name: "Assigned Tasker",
      avatar: null
    };
  };

  return (
    <div className="min-h-screen pb-20 bg-background">
      {/* Header with Search */}
      <div className="bg-primary-solid px-3 py-3 flex flex-col gap-2.5 border-b border-border sticky top-0 z-20">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search tasks..."
              className="pl-9 h-9 bg-background/50 border-border/50 placeholder:text-muted-foreground focus-visible:ring-primary"
            />
          </div>
          <Button
            size="sm"
            onClick={() => navigate("/post-task")}
            className="bg-primary text-primary-foreground hover:bg-primary/90 h-9"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Post Task
          </Button>
        </div>
      </div>

      {/* Quick Filters - Below header like Discover */}
      <div className="border-b border-border bg-background/50 backdrop-blur-sm sticky top-[86px] z-10">
        <div className="flex gap-1.5 px-3 py-2.5 overflow-x-auto">
          <Badge
            variant={activeTab === "all" ? "default" : "secondary"}
            className="cursor-pointer shrink-0 hover:bg-secondary/80 transition-colors"
            onClick={() => setActiveTab("all")}
          >
            All ({getTaskCount("all")})
          </Badge>
          {tabs.map((tab) => {
            const count = getTaskCount(tab.key);
            const Icon = tab.icon;
            return (
              <Badge
                key={tab.key}
                variant={activeTab === tab.key ? "default" : "secondary"}
                className="cursor-pointer shrink-0 hover:bg-secondary/80 transition-colors flex items-center gap-1.5"
                onClick={() => setActiveTab(tab.key)}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label} {count > 0 && `(${count})`}
              </Badge>
            );
          })}
        </div>
      </div>

      {/* Task List */}
      <div className="px-4 py-4 space-y-3">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-card rounded-lg border border-border p-4 space-y-3">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
              <Skeleton className="h-8 w-full" />
            </div>
          ))
        ) : filteredTasks.length === 0 ? (
          <div className="text-center py-12">
            <Clock className="w-12 h-12 mx-auto mb-3 text-muted-foreground/50" />
            <h3 className="text-lg font-semibold mb-1">No tasks found</h3>
            <p className="text-sm text-muted-foreground mb-4">
              {activeTab === "all" 
                ? "You haven't posted any tasks yet"
                : `No tasks in "${tabs.find(t => t.key === activeTab)?.label}" status`
              }
            </p>
            {activeTab === "all" && (
              <Button onClick={() => navigate('/post-task')}>
                <Plus className="w-4 h-4 mr-2" />
                Post Your First Task
              </Button>
            )}
          </div>
        ) : (
          filteredTasks.map((task: any) => {
            const categoryName = task.service_subcategories?.name || task.category || 'Uncategorized';
            const taskerInfo = getTaskerInfo(task);

            return (
              <div
                key={task.id}
                className="bg-card rounded-lg border border-border overflow-hidden hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => navigate(`/tasks/${task.id}`)}
              >
                <div className="p-4 space-y-3">
                  {/* Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-sm mb-1 line-clamp-2">
                        {task.title}
                      </h3>
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="secondary" className="text-xs">
                          {categoryName}
                        </Badge>
                        <TaskStatusBadge status={task.status} size="sm" />
                        {task.is_urgent && (
                          <Badge variant="destructive" className="text-xs">
                            Urgent
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="font-bold text-primary">R{task.budget}</p>
                      <p className="text-xs text-muted-foreground">
                        {task.budget_type || 'Fixed'}
                      </p>
                    </div>
                  </div>

                  {/* Meta info */}
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {formatDistanceToNow(new Date(task.created_at), { addSuffix: true })}
                    </div>
                    {task.bid_count > 0 && (
                      <span className="font-medium text-primary">
                        {task.bid_count} bid{task.bid_count !== 1 ? 's' : ''}
                      </span>
                    )}
                  </div>

                  {/* Tasker info for assigned tasks */}
                  {taskerInfo && (
                    <div className="flex items-center gap-2 p-2 bg-muted rounded-lg">
                      <Avatar className="w-8 h-8">
                        <AvatarImage src={taskerInfo.avatar || undefined} />
                        <AvatarFallback>{taskerInfo.name[0]}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium">{taskerInfo.name}</p>
                        <p className="text-xs text-muted-foreground">Assigned Tasker</p>
                      </div>
                    </div>
                  )}

                  {/* Escrow progress for funded tasks */}
                  {(task.status === 'in_progress' || task.status === 'awaiting_review') && (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">Task Progress</span>
                        <span className="font-medium">
                          {task.status === 'awaiting_review' ? '85%' : '50%'}
                        </span>
                      </div>
                      <Progress 
                        value={task.status === 'awaiting_review' ? 85 : 50} 
                        className="h-1.5"
                      />
                      <p className="text-xs text-muted-foreground">
                        {task.status === 'awaiting_review' 
                          ? 'Task delivered. Release funds after approval.'
                          : 'Funds held securely via TradeSafe Escrow.'
                        }
                      </p>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* FAB */}
      <button
        onClick={() => navigate('/post-task')}
        className="fixed bottom-20 right-4 w-14 h-14 bg-primary text-primary-foreground rounded-full shadow-lg flex items-center justify-center hover:scale-105 transition-transform z-20"
      >
        <Plus className="w-6 h-6" />
      </button>

      <BottomNav />
    </div>
  );
}
