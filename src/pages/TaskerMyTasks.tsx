import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { BottomNav } from "@/components/BottomNav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Search, Sparkles, Clock, DollarSign, Play, Wrench, CheckCircle2, CheckCheck } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useMyTasks } from "@/hooks/useMyTasks";
import { TaskStatusBadge } from "@/components/task/TaskStatusBadge";
import { formatDistanceToNow } from "date-fns";

type TabKey = "recommended" | "pending_bids" | "awaiting_payment" | "ready_to_start" | "active_work" | "awaiting_approval" | "completed";

interface TabConfig {
  key: TabKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const tabs: TabConfig[] = [
  { key: "recommended", label: "Recommended", icon: Sparkles },
  { key: "pending_bids", label: "Bids Submitted", icon: Clock },
  { key: "awaiting_payment", label: "Awaiting Payment", icon: DollarSign },
  { key: "ready_to_start", label: "Ready to Start", icon: Play },
  { key: "active_work", label: "Active Work", icon: Wrench },
  { key: "awaiting_approval", label: "Awaiting Approval", icon: CheckCircle2 },
  { key: "completed", label: "Completed", icon: CheckCheck },
];

export default function TaskerMyTasks() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: tasksData, isLoading } = useMyTasks(user?.id);
  const [activeTab, setActiveTab] = useState<TabKey | "all">("all");

  const getFilteredTasks = () => {
    if (!tasksData) return [];
    
    switch (activeTab) {
      case "all":
        return [...(tasksData.withBids || []), ...(tasksData.assigned || [])];
      case "recommended":
        return tasksData.taskerRecommended || [];
      case "pending_bids":
        return tasksData.taskerPendingBids || [];
      case "awaiting_payment":
        return tasksData.taskerAwaitingPayment || [];
      case "ready_to_start":
        return tasksData.taskerReadyToStart || [];
      case "active_work":
        return tasksData.taskerActiveWork || [];
      case "awaiting_approval":
        return tasksData.taskerAwaitingApproval || [];
      case "completed":
        return tasksData.taskerCompleted || [];
      default:
        return [];
    }
  };

  const filteredTasks = getFilteredTasks();

  const getTaskCount = (tabKey: TabKey | "all") => {
    if (!tasksData) return 0;
    
    switch (tabKey) {
      case "all":
        return (tasksData.withBids?.length || 0) + (tasksData.assigned?.length || 0);
      case "recommended":
        return tasksData.taskerRecommended?.length || 0;
      case "pending_bids":
        return tasksData.taskerPendingBids?.length || 0;
      case "awaiting_payment":
        return tasksData.taskerAwaitingPayment?.length || 0;
      case "ready_to_start":
        return tasksData.taskerReadyToStart?.length || 0;
      case "active_work":
        return tasksData.taskerActiveWork?.length || 0;
      case "awaiting_approval":
        return tasksData.taskerAwaitingApproval?.length || 0;
      case "completed":
        return tasksData.taskerCompleted?.length || 0;
      default:
        return 0;
    }
  };

  const getMyBidForTask = (task: any) => {
    if (!task.bids || !user?.id) return null;
    return task.bids.find((bid: any) => bid.tasker_id === user.id);
  };

  const getClientInfo = (task: any) => {
    if (!task.profiles) return null;
    return {
      name: `${task.profiles.first_name || ''} ${task.profiles.last_name || ''}`.trim() || 'Client',
      avatar: task.profiles.avatar_url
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
            onClick={() => navigate("/discover")}
            className="bg-primary text-primary-foreground hover:bg-primary/90 h-9"
          >
            <Search className="w-4 h-4 mr-1.5" />
            Discover
          </Button>
        </div>

        {/* Quick Actions */}
        <div className="flex gap-2 overflow-x-auto scrollbar-hide -mx-1 px-1">
          <Badge
            variant={activeTab === "all" ? "default" : "secondary"}
            className="cursor-pointer whitespace-nowrap"
            onClick={() => setActiveTab("all")}
          >
            All ({getTaskCount("all")})
          </Badge>
          <Badge
            variant={activeTab === "recommended" ? "default" : "secondary"}
            className="cursor-pointer whitespace-nowrap"
            onClick={() => setActiveTab("recommended")}
          >
            Recommended ({getTaskCount("recommended")})
          </Badge>
          <Badge
            variant={activeTab === "pending_bids" ? "default" : "secondary"}
            className="cursor-pointer whitespace-nowrap"
            onClick={() => setActiveTab("pending_bids")}
          >
            Bids ({getTaskCount("pending_bids")})
          </Badge>
          <Badge
            variant={activeTab === "active_work" ? "default" : "secondary"}
            className="cursor-pointer whitespace-nowrap"
            onClick={() => setActiveTab("active_work")}
          >
            Active ({getTaskCount("active_work")})
          </Badge>
          <Badge
            variant={activeTab === "awaiting_approval" ? "default" : "secondary"}
            className="cursor-pointer whitespace-nowrap"
            onClick={() => setActiveTab("awaiting_approval")}
          >
            Review ({getTaskCount("awaiting_approval")})
          </Badge>
          <Badge
            variant={activeTab === "completed" ? "default" : "secondary"}
            className="cursor-pointer whitespace-nowrap"
            onClick={() => setActiveTab("completed")}
          >
            Completed ({getTaskCount("completed")})
          </Badge>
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
                ? "You haven't placed any bids yet"
                : activeTab === "recommended"
                ? "No recommended tasks available"
                : `No tasks in "${tabs.find(t => t.key === activeTab)?.label}" status`
              }
            </p>
            {activeTab === "all" && (
              <Button onClick={() => navigate('/discover')}>
                <Search className="w-4 h-4 mr-2" />
                Browse Tasks
              </Button>
            )}
          </div>
        ) : (
          filteredTasks.map((task: any) => {
            const categoryName = task.service_subcategories?.name || task.category || 'Uncategorized';
            const clientInfo = getClientInfo(task);
            const myBid = getMyBidForTask(task);
            const isRecommended = activeTab === "recommended";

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
                        {!isRecommended && <TaskStatusBadge status={task.status} size="sm" />}
                        {task.is_urgent && (
                          <Badge variant="destructive" className="text-xs">
                            Urgent
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      {myBid ? (
                        <>
                          <p className="font-bold text-primary">R{myBid.amount}</p>
                          <p className="text-xs text-muted-foreground">Your bid</p>
                        </>
                      ) : (
                        <>
                          <p className="font-bold text-primary">R{task.budget}</p>
                          <p className="text-xs text-muted-foreground">
                            {task.budget_type || 'Fixed'}
                          </p>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Meta info */}
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {formatDistanceToNow(new Date(task.created_at), { addSuffix: true })}
                    </div>
                    {!isRecommended && task.bid_count > 0 && (
                      <span className="font-medium text-primary">
                        {task.bid_count} bid{task.bid_count !== 1 ? 's' : ''}
                      </span>
                    )}
                  </div>

                  {/* Client info for assigned tasks */}
                  {clientInfo && !isRecommended && (
                    <div className="flex items-center gap-2 p-2 bg-muted rounded-lg">
                      <Avatar className="w-8 h-8">
                        <AvatarImage src={clientInfo.avatar || undefined} />
                        <AvatarFallback>{clientInfo.name[0]}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium">{clientInfo.name}</p>
                        <p className="text-xs text-muted-foreground">Client</p>
                      </div>
                    </div>
                  )}

                  {/* Escrow progress for active work */}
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
                          ? 'Awaiting client approval for payment release.'
                          : 'Task in progress. Keep client updated.'
                        }
                      </p>
                    </div>
                  )}

                  {/* Bid status for pending bids */}
                  {myBid && myBid.status === 'pending' && (
                    <div className="p-2 bg-muted rounded-lg">
                      <p className="text-xs text-muted-foreground">
                        Bid submitted • {myBid.eta_days} day{myBid.eta_days !== 1 ? 's' : ''} ETA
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
        onClick={() => navigate('/discover')}
        className="fixed bottom-20 right-4 w-14 h-14 bg-primary text-primary-foreground rounded-full shadow-lg flex items-center justify-center hover:scale-105 transition-transform z-20"
      >
        <Search className="w-6 h-6" />
      </button>

      <BottomNav />
    </div>
  );
}
