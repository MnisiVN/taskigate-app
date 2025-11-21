import { useState, useMemo, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { BottomNav } from "@/components/BottomNav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Search, Sparkles, Clock, DollarSign, Play, Wrench, CheckCircle2, CheckCheck, AlertCircle, Compass, Loader2 } from "lucide-react";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useAuth } from "@/contexts/AuthContext";
import { useMyTasks } from "@/hooks/useMyTasks";
import { TaskStatusBadge } from "@/components/task/TaskStatusBadge";
import { formatDistanceToNow } from "date-fns";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import { PullToRefreshIndicator } from "@/components/PullToRefreshIndicator";
type TabKey = "recommended" | "pending_bids" | "awaiting_payment" | "ready_to_start" | "active_work" | "awaiting_approval" | "completed";
interface TabConfig {
  key: TabKey;
  label: string;
  icon: React.ComponentType<{
    className?: string;
  }>;
}
const tabs: TabConfig[] = [{
  key: "recommended",
  label: "Recommended",
  icon: Sparkles
}, {
  key: "pending_bids",
  label: "Bids Submitted",
  icon: Clock
}, {
  key: "awaiting_payment",
  label: "Awaiting Payment",
  icon: DollarSign
}, {
  key: "ready_to_start",
  label: "Ready to Start",
  icon: Play
}, {
  key: "active_work",
  label: "Active Work",
  icon: Wrench
}, {
  key: "awaiting_approval",
  label: "Awaiting Approval",
  icon: CheckCircle2
}, {
  key: "completed",
  label: "Completed",
  icon: CheckCheck
}];
export default function TaskerMyTasks() {
  const navigate = useNavigate();
  const {
    user
  } = useAuth();
  const {
    data: tasksData,
    isLoading,
    error,
    refetch
  } = useMyTasks(user?.id);
  const [activeTab, setActiveTab] = useState<TabKey | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  
  // Infinite scroll state
  const [displayCount, setDisplayCount] = useState(20);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  // Pull to refresh
  const { scrollableRef, isPulling, isRefreshing, pullDistance, threshold } = usePullToRefresh({
    onRefresh: async () => {
      await refetch();
    },
  });
  const getFilteredTasks = () => {
    if (!tasksData) return [];
    switch (activeTab) {
      case "all":
        return tasksData.all || [];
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
  const filteredTasks = useMemo(() => {
    const tasks = getFilteredTasks();
    if (!searchQuery.trim()) return tasks;
    const query = searchQuery.toLowerCase();
    return tasks.filter((task: any) => {
      const title = task.title?.toLowerCase() || '';
      const description = task.description?.toLowerCase() || '';
      const categoryName = task.service_subcategories?.name?.toLowerCase() || task.category?.toLowerCase() || '';
      const budget = task.budget?.toString() || '';
      const clientName = task.profiles ? `${task.profiles.first_name || ''} ${task.profiles.last_name || ''}`.toLowerCase() : '';
      return title.includes(query) || description.includes(query) || categoryName.includes(query) || budget.includes(query) || clientName.includes(query);
    });
  }, [getFilteredTasks, searchQuery]);
  
  // Get visible tasks for infinite scroll
  const visibleTasks = useMemo(() => {
    return filteredTasks.slice(0, displayCount);
  }, [filteredTasks, displayCount]);
  
  const hasMore = displayCount < filteredTasks.length;
  
  // Reset display count when filters change
  useMemo(() => {
    setDisplayCount(20);
  }, [filteredTasks.length, activeTab]);

  // Intersection observer for infinite scroll
  useEffect(() => {
    if (!loadMoreRef.current || !hasMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setDisplayCount(prev => prev + 20);
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(loadMoreRef.current);

    return () => observer.disconnect();
  }, [hasMore]);
  const getTaskCount = (tabKey: TabKey | "all") => {
    if (!tasksData) return 0;
    switch (tabKey) {
      case "all":
        return tasksData.all?.length || 0;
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
    if (!task.bids || !Array.isArray(task.bids) || !user?.id) return null;
    return task.bids.find((bid: any) => bid?.tasker_id === user.id);
  };
  const getClientInfo = (task: any) => {
    if (!task.profiles) return null;
    return {
      name: `${task.profiles.first_name || ''} ${task.profiles.last_name || ''}`.trim() || 'Client',
      avatar: task.profiles.avatar_url
    };
  };
  if (error) {
    return <div className="min-h-screen pb-20 bg-background">
        <div className="bg-primary-solid px-3 py-3 border-b border-border">
          <h1 className="text-lg font-semibold">My Tasks</h1>
        </div>
        <div className="p-4">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Failed to load tasks. Please try refreshing the page.
            </AlertDescription>
          </Alert>
        </div>
        <BottomNav />
      </div>;
  }
  return <div ref={scrollableRef} className="min-h-screen pb-20 bg-background overflow-auto">
      <PullToRefreshIndicator 
        isPulling={isPulling}
        isRefreshing={isRefreshing}
        pullDistance={pullDistance}
        threshold={threshold}
      />
      
      {/* Header with Search */}
      <div className="bg-primary-solid px-3 py-3 flex flex-col gap-2.5 border-b border-border sticky top-0 z-20">
        <div className="flex items-center gap-2">
          <div className="flex-1 relative">
            <Input type="search" placeholder="Search tasks..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pl-10 pr-10 bg-card border-border rounded-2xl" />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-muted-foreground" />
          </div>
          
          
        </div>
      </div>

      {/* Quick Filter Badges */}
      <div className="px-[10px] py-3 border-b border-border">
        <ScrollArea className="w-full whitespace-nowrap">
          <div className="flex gap-2">
            <Badge variant={activeTab === "all" ? "default" : "outline"} className="cursor-pointer rounded-full px-3 py-1.5 text-xs hover:bg-primary/10 transition-colors" onClick={() => setActiveTab("all")}>
              All ({getTaskCount("all")})
            </Badge>
            {tabs.map(tab => {
            const count = getTaskCount(tab.key);
            const Icon = tab.icon;
            return <Badge key={tab.key} variant={activeTab === tab.key ? "default" : "outline"} className="cursor-pointer rounded-full px-3 py-1.5 text-xs hover:bg-primary/10 transition-colors" onClick={() => setActiveTab(tab.key)}>
                  <Icon className="w-3.5 h-3.5 mr-1.5" />
                  {tab.label} {count > 0 && `(${count})`}
                </Badge>;
          })}
          </div>
          <ScrollBar orientation="horizontal" className="hidden" />
        </ScrollArea>
      </div>

      {/* Task List */}
      <div className="px-[10px] py-4 md:py-6 space-y-3 md:space-y-4">
        {isLoading ? Array.from({
        length: 3
      }).map((_, i) => <div key={i} className="bg-card rounded-lg border border-border p-4 space-y-3">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
              <Skeleton className="h-8 w-full" />
            </div>) : filteredTasks.length === 0 ? <div className="text-center py-12">
            <Clock className="w-12 h-12 mx-auto mb-3 text-muted-foreground/50" />
            <h3 className="text-lg font-semibold mb-1">
              {searchQuery ? "No matching tasks" : "No tasks found"}
            </h3>
            <p className="text-sm text-muted-foreground mb-4">
              {searchQuery ? "Try adjusting your search terms" : activeTab === "all" ? "No tasks available. Browse tasks to place bids." : activeTab === "recommended" ? "No recommended tasks at the moment. Check back soon!" : `No tasks in "${tabs.find(t => t.key === activeTab)?.label}" status`}
            </p>
            {!searchQuery && (activeTab === "all" || activeTab === "recommended") && <Button onClick={() => navigate('/discover')}>
                <Compass className="w-4 h-4 mr-2" />
                Browse Tasks
              </Button>}
          </div> : <>
            {visibleTasks.map((task: any) => {
        if (!task) return null;
        const categoryName = task.service_subcategories?.name || task.category || 'Uncategorized';
        const clientInfo = getClientInfo(task);
        const myBid = getMyBidForTask(task);
        const bidCount = task.bid_count ?? (Array.isArray(task.bids) ? task.bids.length : 0);
        const isRecommended = activeTab === "recommended";
        return <div key={task.id} className="bg-card rounded-lg border border-border overflow-hidden transition-smooth hover:shadow-card active:scale-[0.99] cursor-pointer shadow-card" onClick={() => navigate(`/tasks/${task.id}`)}>
                <div className="p-3 space-y-1">
                  {/* Header - Title & Status */}
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-sm text-foreground line-clamp-1 flex-1 leading-tight">
                      {task.title}
                    </h3>
                    {!isRecommended && <TaskStatusBadge status={task.status} size="sm" />}
                  </div>
                  
                  {/* Category & Urgent Badge */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Badge variant="secondary" className="rounded-full text-[10px] px-2 py-0.5">
                      {categoryName}
                    </Badge>
                    {task.is_urgent && (
                      <Badge variant="destructive" className="rounded-full text-[10px] px-2 py-0.5">
                        Urgent
                      </Badge>
                    )}
                  </div>

                  {/* My Bid or Budget Info */}
                  {myBid ? (
                    <div className="flex items-center gap-1.5 py-0.5">
                      <span className="text-[10px] text-muted-foreground">Your bid:</span>
                      <span className="font-bold text-primary text-sm">R{myBid.amount}</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                      <span>Budget: R{task.budget}</span>
                      {task.budget_type && <span>• {task.budget_type}</span>}
                    </div>
                  )}

                  {/* Footer - Bids & Time */}
                  <div className="flex items-center justify-between gap-2 text-[10px]">
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <Clock className="w-3 h-3" />
                      <span>{task.created_at && formatDistanceToNow(new Date(task.created_at), { addSuffix: true })}</span>
                    </div>
                    {!isRecommended && bidCount > 0 && (
                      <span className="font-medium text-primary">
                        {bidCount} {bidCount === 1 ? 'bid' : 'bids'}
                      </span>
                    )}
                  </div>

                  {/* Client info for assigned tasks */}
                  {clientInfo && !isRecommended && (
                    <div className="flex items-center gap-1.5 py-0.5">
                      <Avatar className="h-4 w-4">
                        <AvatarImage src={clientInfo.avatar || undefined} />
                        <AvatarFallback className="text-[8px]">{clientInfo.name[0]}</AvatarFallback>
                      </Avatar>
                      <span className="text-[10px] text-muted-foreground">{clientInfo.name}</span>
                    </div>
                  )}

                  {/* Escrow progress for active work */}
                  {(task.status === 'in_progress' || task.status === 'awaiting_review') && (
                    <div className="space-y-0.5">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-muted-foreground">Progress</span>
                        <span className="font-medium">
                          {task.status === 'awaiting_review' ? '85%' : '50%'}
                        </span>
                      </div>
                      <Progress value={task.status === 'awaiting_review' ? 85 : 50} className="h-1" />
                    </div>
                  )}

                  {/* Bid status for pending bids */}
                  {myBid && myBid.status === 'pending' && (
                    <div className="text-[10px] text-muted-foreground">
                      Bid submitted • {myBid.eta_days} day{myBid.eta_days !== 1 ? 's' : ''} ETA
                    </div>
                  )}
                </div>
              </div>;
      })}
            
            {/* Load more trigger */}
            <div ref={loadMoreRef} className="py-6 text-center">
              {hasMore ? (
                <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto" />
              ) : visibleTasks.length > 0 && (
                <p className="text-sm text-muted-foreground">No more tasks</p>
              )}
            </div>
          </>}
      </div>

      {/* FAB */}
      <button onClick={() => navigate('/discover')} className="fixed bottom-20 right-4 w-14 h-14 bg-primary text-primary-foreground rounded-full shadow-lg flex items-center justify-center hover:scale-105 transition-transform z-20">
        <Search className="w-6 h-6" />
      </button>

      <BottomNav />
    </div>;
}