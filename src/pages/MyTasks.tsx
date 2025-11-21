import { useState, useMemo, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { BottomNav } from "@/components/BottomNav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { Search, Plus, Clock, ClipboardList, AlertTriangle, CheckCheck, AlertCircle, Loader2 } from "lucide-react";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useAuth } from "@/contexts/AuthContext";
import { useMyTasks } from "@/hooks/useMyTasks";
import { TaskStatusBadge } from "@/components/task/TaskStatusBadge";
import { formatDistanceToNow } from "date-fns";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import { PullToRefreshIndicator } from "@/components/PullToRefreshIndicator";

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
  const { data: tasksData, isLoading, error, refetch } = useMyTasks(user?.id);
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

  const filteredTasks = useMemo(() => {
    const tasks = getFilteredTasks();
    
    if (!searchQuery.trim()) return tasks;
    
    const query = searchQuery.toLowerCase();
    return tasks.filter((task: any) => {
      const title = task.title?.toLowerCase() || '';
      const description = task.description?.toLowerCase() || '';
      const categoryName = task.service_subcategories?.name?.toLowerCase() || task.category?.toLowerCase() || '';
      const budget = task.budget?.toString() || '';
      
      return title.includes(query) || 
             description.includes(query) || 
             categoryName.includes(query) ||
             budget.includes(query);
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

  const getTaskCount = (tabKey: TabKey | "all") => {
    if (!tasksData) return 0;
    
    switch (tabKey) {
      case "all":
        return tasksData.all?.length || 0;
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


  const getTaskerInfo = (task: any) => {
    if (!task.accepted_bid_id || !task.bids || !Array.isArray(task.bids)) return null;
    
    const acceptedBid = task.bids.find((bid: any) => bid?.id === task.accepted_bid_id);
    if (!acceptedBid) return null;

    return {
      name: "Assigned Tasker",
      avatar: null
    };
  };

  if (error) {
    return (
      <div className="min-h-screen pb-20 bg-background max-w-[375px] md:max-w-3xl mx-auto">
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
      </div>
    );
  }

  return (
    <div ref={scrollableRef} className="min-h-screen pb-20 bg-background max-w-[375px] md:max-w-3xl mx-auto overflow-auto">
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
            <Input
              type="search"
              placeholder="Search tasks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-10 bg-card border-border rounded-2xl"
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-muted-foreground" />
          </div>
          
          <Button 
            variant="outline" 
            size="icon" 
            onClick={() => navigate("/post-task")}
            className="rounded-lg"
          >
            <Plus className="w-[18px] h-[18px]" />
          </Button>
        </div>
      </div>

      {/* Quick Filter Badges */}
      <div className="px-2 py-3 border-b border-border">
        <ScrollArea className="w-full whitespace-nowrap">
          <div className="flex gap-2">
            <Badge
              variant={activeTab === "all" ? "default" : "outline"}
              className="cursor-pointer rounded-full px-3 py-1.5 text-xs hover:bg-primary/10 transition-colors"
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
                  variant={activeTab === tab.key ? "default" : "outline"}
                  className="cursor-pointer rounded-full px-3 py-1.5 text-xs hover:bg-primary/10 transition-colors"
                  onClick={() => setActiveTab(tab.key)}
                >
                  <Icon className="w-3.5 h-3.5 mr-1.5" />
                  {tab.label} {count > 0 && `(${count})`}
                </Badge>
              );
            })}
          </div>
          <ScrollBar orientation="horizontal" className="hidden" />
        </ScrollArea>
      </div>

      {/* Task List */}
      <div className="px-2 md:px-3 py-4 md:py-6 space-y-3 md:space-y-4">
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
            <h3 className="text-lg font-semibold mb-1">
              {searchQuery ? "No matching tasks" : "No tasks found"}
            </h3>
            <p className="text-sm text-muted-foreground mb-4">
              {searchQuery 
                ? "Try adjusting your search terms"
                : activeTab === "all" 
                  ? "You haven't posted any tasks yet"
                  : `No tasks in "${tabs.find(t => t.key === activeTab)?.label}" status`
              }
            </p>
            {!searchQuery && activeTab === "all" && (
              <Button onClick={() => navigate('/post-task')}>
                <Plus className="w-4 h-4 mr-2" />
                Post Your First Task
              </Button>
            )}
          </div>
        ) : (
          <>
            {visibleTasks.map((task: any) => {
              if (!task) return null;
              const categoryName = task.service_subcategories?.name || task.category || 'Uncategorized';
              const taskerInfo = getTaskerInfo(task);
              const bidCount = task.bid_count ?? (Array.isArray(task.bids) ? task.bids.length : 0);

              return (
                <div
                  key={task.id}
                  className="bg-card rounded-lg border border-border overflow-hidden transition-smooth hover:shadow-card active:scale-[0.99] cursor-pointer shadow-card"
                  onClick={() => navigate(`/tasks/${task.id}`)}
                >
                  <div className="p-3 space-y-1">
                    {/* Header - Title & Status */}
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-sm text-foreground line-clamp-1 flex-1 leading-tight">
                        {task.title}
                      </h3>
                      <TaskStatusBadge status={task.status} size="sm" />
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

                    {/* Bids or Tasker Info */}
                    {taskerInfo ? (
                      <div className="flex items-center gap-1.5 py-0.5">
                        <Avatar className="h-4 w-4">
                          <AvatarImage src={taskerInfo.avatar || undefined} />
                          <AvatarFallback className="text-[8px]">{taskerInfo.name[0]}</AvatarFallback>
                        </Avatar>
                        <span className="text-[10px] text-muted-foreground">{taskerInfo.name}</span>
                      </div>
                    ) : bidCount > 0 && (
                      <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                        <ClipboardList className="w-3 h-3" />
                        <span>{bidCount} {bidCount === 1 ? 'bid' : 'bids'}</span>
                      </div>
                    )}

                    {/* Footer - Budget & Time */}
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <span className="text-sm font-bold text-primary flex-shrink-0">
                        R{task.budget}
                      </span>
                      {task.created_at && (
                        <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                          <Clock className="w-3 h-3" />
                          <span>{formatDistanceToNow(new Date(task.created_at), { addSuffix: true })}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            
            {/* Load more trigger */}
            <div ref={loadMoreRef} className="py-6 text-center">
              {hasMore ? (
                <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto" />
              ) : visibleTasks.length > 0 && (
                <p className="text-sm text-muted-foreground">No more tasks</p>
              )}
            </div>
          </>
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
