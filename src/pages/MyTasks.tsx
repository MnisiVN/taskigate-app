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
      <div className="px-1 py-3 border-b border-border">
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
      <div className="px-1 py-4 md:py-6 grid grid-cols-2 gap-3">
        {isLoading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-card rounded-lg border border-border overflow-hidden">
              <Skeleton className="aspect-[4/3] w-full" />
              <div className="p-3 space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          ))
        ) : filteredTasks.length === 0 ? (
          <div className="col-span-2 text-center py-12">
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
              const photos = task.attachments || [];
              const timeAgo = task.created_at ? formatDistanceToNow(new Date(task.created_at), { addSuffix: true }) : '';

              return (
                <div
                  key={task.id}
                  className="overflow-hidden hover:shadow-card transition-all duration-200 cursor-pointer group relative border-border/50 bg-card rounded-lg border"
                  onClick={() => navigate(`/tasks/${task.id}`)}
                >
                  {/* Image Section */}
                  <div className="aspect-[4/3] bg-secondary relative overflow-hidden">
                    {photos.length > 0 ? (
                      <img 
                        src={photos[0]} 
                        alt={task.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <ClipboardList className="h-12 w-12 text-muted-foreground/30" />
                      </div>
                    )}
                    
                    {/* Badges overlay on image */}
                    <div className="absolute top-2 left-2 right-2 flex justify-between items-start">
                      <div className="flex gap-1 flex-wrap">
                        {task.is_urgent && (
                          <Badge variant="destructive" className="shadow-sm text-[10px] px-1.5 py-0.5">
                            Urgent
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  {/* Content Section */}
                  <div className="p-3 space-y-2">
                    {/* Title */}
                    <h3 className="font-medium text-sm leading-tight line-clamp-2 min-h-[2.5rem]">
                      {task.title}
                    </h3>
                    
                    {/* Category Badge */}
                    <div>
                      <Badge variant="secondary" className="text-[10px] font-normal">
                        {categoryName}
                      </Badge>
                    </div>
                    
                    {/* Price */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-baseline gap-1">
                        <span className="text-lg font-bold text-primary">
                          R{task.budget}
                        </span>
                      </div>
                      {bidCount > 0 && (
                        <span className="text-xs text-muted-foreground">
                          {bidCount} {bidCount === 1 ? "offer" : "offers"}
                        </span>
                      )}
                    </div>
                    
                    {/* Location & Time */}
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <TaskStatusBadge status={task.status} size="sm" />
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        <span>{timeAgo}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
            
            {/* Load more trigger */}
            <div ref={loadMoreRef} className="col-span-2 py-6 text-center">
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
