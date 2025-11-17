import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { BottomNav } from "@/components/BottomNav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Bell, Search, Plus, MessageSquare, Wallet, Clock, Scale, CheckCircle2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useMyTasks } from "@/hooks/useMyTasks";
import { TaskStatusBadge } from "@/components/task/TaskStatusBadge";
import { formatDistanceToNow } from "date-fns";

type TabKey = "all" | "awaiting_bids" | "review_bids" | "assigned" | "in_progress" | "awaiting_review" | "completed" | "disputed";

interface TabConfig {
  key: TabKey;
  label: string;
}

const tabs: TabConfig[] = [
  { key: "all", label: "All" },
  { key: "awaiting_bids", label: "Awaiting Bids" },
  { key: "review_bids", label: "Review Bids" },
  { key: "assigned", label: "Assigned" },
  { key: "in_progress", label: "In Progress" },
  { key: "awaiting_review", label: "Awaiting Review" },
  { key: "completed", label: "Completed" },
  { key: "disputed", label: "Disputed" },
];

export default function MyTasks() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { data: tasksData, isLoading } = useMyTasks(user?.id);
  const [activeTab, setActiveTab] = useState<TabKey>("all");

  const getFilteredTasks = () => {
    if (!tasksData) return [];
    
    switch (activeTab) {
      case "all":
        return tasksData.posted || [];
      case "awaiting_bids":
        return tasksData.clientOpen || [];
      case "review_bids":
        return tasksData.clientReviewBids || [];
      case "assigned":
        return [...(tasksData.clientAwaitingStart || []), ...(tasksData.clientPendingPayment || [])];
      case "in_progress":
        return tasksData.clientInProgress || [];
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

  const getTaskCount = (tabKey: TabKey) => {
    if (!tasksData) return 0;
    
    switch (tabKey) {
      case "all":
        return tasksData.posted?.length || 0;
      case "awaiting_bids":
        return tasksData.clientOpen?.length || 0;
      case "review_bids":
        return tasksData.clientReviewBids?.length || 0;
      case "assigned":
        return (tasksData.clientAwaitingStart?.length || 0) + (tasksData.clientPendingPayment?.length || 0);
      case "in_progress":
        return tasksData.clientInProgress?.length || 0;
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

  const getActionButton = (task: any) => {
    if (task.status === 'open' && task.bid_count > 0) {
      return (
        <Button 
          size="sm" 
          onClick={() => navigate(`/tasks/${task.id}`)}
          className="w-full"
        >
          View {task.bid_count} Bid{task.bid_count !== 1 ? 's' : ''}
        </Button>
      );
    }
    
    if (task.status === 'awaiting_review') {
      return (
        <Button 
          size="sm" 
          onClick={() => navigate(`/tasks/${task.id}`)}
          className="w-full"
        >
          <CheckCircle2 className="w-4 h-4 mr-1" />
          Approve Completion
        </Button>
      );
    }
    
    if (task.status === 'assigned' || task.status === 'funded' || task.status === 'in_progress') {
      return (
        <Button 
          size="sm" 
          variant="outline"
          onClick={() => navigate(`/messages?task=${task.id}`)}
          className="w-full"
        >
          <MessageSquare className="w-4 h-4 mr-1" />
          Chat with Tasker
        </Button>
      );
    }

    if (task.status === 'completed') {
      return (
        <Button 
          size="sm" 
          variant="secondary"
          onClick={() => navigate(`/tasks/${task.id}`)}
          className="w-full"
        >
          View Details
        </Button>
      );
    }

    if (task.status === 'disputed') {
      return (
        <Button 
          size="sm" 
          variant="destructive"
          onClick={() => navigate(`/tasks/${task.id}`)}
          className="w-full"
        >
          <Scale className="w-4 h-4 mr-1" />
          View Dispute
        </Button>
      );
    }

    return (
      <Button 
        size="sm" 
        variant="outline"
        onClick={() => navigate(`/tasks/${task.id}`)}
        className="w-full"
      >
        View Details
      </Button>
    );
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
      {/* Header */}
      <div className="bg-card px-4 py-3 border-b border-border sticky top-0 z-10">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Avatar className="w-9 h-9 border-2 border-primary">
              <AvatarImage src={profile?.avatar_url || undefined} />
              <AvatarFallback>
                {profile?.first_name?.[0]}{profile?.last_name?.[0]}
              </AvatarFallback>
            </Avatar>
            <div>
              <h1 className="text-sm font-semibold text-foreground">My Tasks</h1>
              <p className="text-xs text-muted-foreground">
                {filteredTasks.length} task{filteredTasks.length !== 1 ? 's' : ''}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="relative">
              <Bell className="w-5 h-5" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-destructive rounded-full" />
            </Button>
            <Button variant="ghost" size="icon">
              <Search className="w-5 h-5" />
            </Button>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-hide">
          <Button
            size="sm"
            onClick={() => navigate('/post-task')}
            className="flex-shrink-0"
          >
            <Plus className="w-4 h-4 mr-1" />
            Post Task
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => navigate('/messages')}
            className="flex-shrink-0"
          >
            <MessageSquare className="w-4 h-4 mr-1" />
            Messages
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => navigate('/profile?tab=wallet')}
            className="flex-shrink-0"
          >
            <Wallet className="w-4 h-4 mr-1" />
            Wallet
          </Button>
        </div>
      </div>

      {/* Status Tabs */}
      <div className="sticky top-[120px] z-10 bg-background border-b border-border">
        <div className="flex gap-2 overflow-x-auto px-4 py-3 scrollbar-hide">
          {tabs.map((tab) => {
            const count = getTaskCount(tab.key);
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  activeTab === tab.key
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:bg-muted/80"
                }`}
              >
                {tab.label}
                {count > 0 && (
                  <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-background/20 text-[10px]">
                    {count}
                  </span>
                )}
              </button>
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

                  {/* Action button */}
                  <div onClick={(e) => e.stopPropagation()}>
                    {getActionButton(task)}
                  </div>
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
