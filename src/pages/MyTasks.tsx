import { useState, useMemo, useRef, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { BottomNav } from "@/components/BottomNav";
import { SidebarNav } from "@/components/layout/SidebarNav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { MyTasksCardListSkeleton } from "@/components/skeletons/TaskCardSkeleton";
import { Input } from "@/components/ui/input";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { Search, Plus, Clock, ClipboardList, AlertTriangle, CheckCheck, AlertCircle, Loader2, MapPin, Sparkles, Play, CreditCard, FileEdit } from "lucide-react";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useAuth } from "@/contexts/AuthContext";
import { useMyTasks } from "@/hooks/useMyTasks";
import { cn, formatTaskBudget } from "@/lib/utils";
import { TaskStatusBadge } from "@/components/task/TaskStatusBadge";
import { formatDistanceToNow } from "date-fns";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import { PullToRefreshIndicator } from "@/components/PullToRefreshIndicator";
import { getCategoryIcon } from "@/lib/iconMapping";
import { usePrefetchTaskDetails } from "@/hooks/usePrefetchTaskDetails";
import { useWindowVirtualScroll } from "@/hooks/useVirtualScroll";
import { useScrollDirection } from "@/hooks/useScrollDirection";
import { ReviewSheet } from "@/components/ReviewSheet";
type TabKey = "active" | "awaiting_payment" | "review_bids" | "awaiting_review" | "disputed" | "amendments" | "completed";
interface TabConfig {
  key: TabKey;
  label: string;
  icon: React.ComponentType<{
    className?: string;
  }>;
}
const tabs: TabConfig[] = [{
  key: "active",
  label: "Active",
  icon: Play
}, {
  key: "awaiting_payment",
  label: "Awaiting Payment",
  icon: CreditCard
}, {
  key: "review_bids",
  label: "Review Bids",
  icon: ClipboardList
}, {
  key: "awaiting_review",
  label: "Awaiting Client Review",
  icon: Clock
}, {
  key: "disputed",
  label: "Disputed",
  icon: AlertTriangle
}, {
  key: "amendments",
  label: "Issues",
  icon: FileEdit
}, {
  key: "completed",
  label: "Completed",
  icon: CheckCheck
}];

// Map URL filter params to tab keys
const filterToTabMap: Record<string, TabKey | "all"> = {
  assigned: "awaiting_payment",
  open: "review_bids",
  awaiting_review: "awaiting_review",
  disputed: "disputed",
  amendment_requested: "amendments",
  completed: "completed",
};

export default function MyTasks() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const isFabVisible = useScrollDirection();
  const {
    user,
    profile,
    loading: authLoading,
  } = useAuth();
  const {
    data: tasksData,
    isLoading,
    error,
    refetch,
  } = useMyTasks(user?.id);

  // Match Discover/Home: isLoading is true only when no cached data AND fetch in progress
  const isPageLoading = authLoading || !user?.id || isLoading;

  const { prefetchOnHover } = usePrefetchTaskDetails();

  // Track if we've processed initial URL params to avoid race conditions
  const hasProcessedParams = useRef(false);

  // Get initial tab from URL filter or tab param
  const filterParam = searchParams.get("filter");
  const tabParamInit = searchParams.get("tab") as TabKey | null;
  const initialTab = tabParamInit && tabs.some(t => t.key === tabParamInit)
    ? tabParamInit
    : filterParam 
      ? filterToTabMap[filterParam] || "all" 
      : "all";
  
  const [activeTab, setActiveTab] = useState<TabKey | "all">(initialTab);
  const [searchQuery, setSearchQuery] = useState("");
  
  // Review sheet state
  const [reviewSheetOpen, setReviewSheetOpen] = useState(false);
  const [reviewTaskData, setReviewTaskData] = useState<{
    taskId: string;
    taskTitle: string;
    tasker: {
      user_id: string;
      first_name: string | null;
      last_name: string | null;
      avatar_url: string | null;
    };
  } | null>(null);

  // Update tab when URL filter changes and handle review param - delay clearing to prevent race condition
  useEffect(() => {
    const filterParam = searchParams.get("filter");
    const tabParam = searchParams.get("tab") as TabKey | null;
    const reviewParam = searchParams.get("review");

    // IMPORTANT: if we have a review param, keep it in the URL until we have the data needed
    // to open the modal (otherwise it gets cleared before tasksData is loaded).
    if (reviewParam) {
      const taskToReview = tasksData?.clientCompleted?.find((t: any) => t.id === reviewParam);
      const acceptedBid = taskToReview?.bids?.find?.((b: any) => b.id === taskToReview.accepted_bid_id);

      if (taskToReview && acceptedBid?.profiles) {
        setReviewTaskData({
          taskId: taskToReview.id,
          taskTitle: taskToReview.title,
          tasker: {
            user_id: acceptedBid.tasker_id,
            first_name: acceptedBid.profiles.first_name,
            last_name: acceptedBid.profiles.last_name,
            avatar_url: acceptedBid.profiles.avatar_url,
          },
        });
        setReviewSheetOpen(true);

        // Clear the review param once we've successfully opened the sheet
        const newParams = new URLSearchParams(searchParams);
        newParams.delete("review");
        newParams.delete("tab");
        setSearchParams(newParams, { replace: true });
      }

      return;
    }

    // Handle tab param (e.g., from completion navigation or bid submission)
    if (tabParam && tabs.some(t => t.key === tabParam)) {
      setActiveTab(tabParam);
      // Clear params after setting tab
      setTimeout(() => {
        const newParams = new URLSearchParams(searchParams);
        newParams.delete("tab");
        setSearchParams(newParams, { replace: true });
      }, 0);
    } else if (tabParam === "completed") {
      setActiveTab("completed");
      setTimeout(() => {
        const newParams = new URLSearchParams(searchParams);
        newParams.delete("tab");
        setSearchParams(newParams, { replace: true });
      }, 0);
    } else if (tabParam === "amendments") {
      setActiveTab("amendments");
      setTimeout(() => {
        const newParams = new URLSearchParams(searchParams);
        newParams.delete("tab");
        setSearchParams(newParams, { replace: true });
      }, 0);
    } else if (filterParam && !hasProcessedParams.current) {
      const mappedTab = filterToTabMap[filterParam];
      if (mappedTab) {
        setActiveTab(mappedTab);
      }
      hasProcessedParams.current = true;
      setTimeout(() => {
        setSearchParams({}, { replace: true });
      }, 0);
    }
  }, [searchParams, setSearchParams, tasksData?.clientCompleted]);

  // Infinite scroll state
  const [displayCount, setDisplayCount] = useState(20);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  // Pull to refresh
  const {
    scrollableRef,
    isPulling,
    isRefreshing,
    pullDistance,
    threshold
  } = usePullToRefresh({
    onRefresh: async () => {
      await refetch();
    }
  });
  const getFilteredTasks = () => {
    if (!tasksData) return [];
    switch (activeTab) {
      case "all":
        return tasksData.all || [];
      case "active":
        return tasksData.clientInProgress || [];
      case "awaiting_payment":
        return tasksData.clientPendingPayment || [];
      case "review_bids":
        return tasksData.clientReviewBids || [];
      case "awaiting_review":
        return tasksData.clientApproveCompletion || [];
      case "completed":
        return tasksData.clientCompleted || [];
      case "disputed":
        return tasksData.clientDisputed || [];
      case "amendments":
        return tasksData.clientAmendmentRequested || [];
      default:
        return [];
    }
  };
  const filteredTasks = useMemo(() => {
    const tasks = getFilteredTasks();
    if (!searchQuery.trim()) return tasks;
    const query = searchQuery.toLowerCase();
    return tasks.filter((task: any) => {
      const title = task.title?.toLowerCase() || "";
      const description = task.description?.toLowerCase() || "";
      const categoryName = task.service_subcategories?.name?.toLowerCase() || task.category?.toLowerCase() || "";
      const budget = task.budget?.toString() || "";
      return title.includes(query) || description.includes(query) || categoryName.includes(query) || budget.includes(query);
    });
  }, [getFilteredTasks, searchQuery]);

  // Virtual scroll setup
  const {
    containerRef: virtualContainerRef,
    getVirtualItems,
    totalHeight,
    shouldVirtualize,
  } = useWindowVirtualScroll({
    itemCount: filteredTasks.length,
    estimatedItemHeight: 200,
    overscan: 5,
    containerOffset: 140,
  });

  // Get visible tasks for infinite scroll or virtual scroll
  const visibleTasks = useMemo(() => {
    if (shouldVirtualize) {
      return getVirtualItems(filteredTasks);
    }
    return filteredTasks.slice(0, displayCount).map((item, index) => ({
      item,
      index,
      style: {},
    }));
  }, [filteredTasks, displayCount, shouldVirtualize, getVirtualItems]);
  
  const hasMore = !shouldVirtualize && displayCount < filteredTasks.length;

  // Reset display count when filters change
  useMemo(() => {
    setDisplayCount(20);
  }, [filteredTasks.length, activeTab]);
  const getTaskCount = useCallback((tabKey: TabKey | "all") => {
    if (!tasksData) return 0;
    switch (tabKey) {
      case "all":
        return tasksData.all?.length || 0;
      case "active":
        return tasksData.clientInProgress?.length || 0;
      case "awaiting_payment":
        return tasksData.clientPendingPayment?.length || 0;
      case "review_bids":
        return tasksData.clientReviewBids?.length || 0;
      case "awaiting_review":
        return tasksData.clientApproveCompletion?.length || 0;
      case "completed":
        return tasksData.clientCompleted?.length || 0;
      case "disputed":
        return tasksData.clientDisputed?.length || 0;
      case "amendments":
        return tasksData.clientAmendmentRequested?.length || 0;
      default:
        return 0;
    }
  }, [tasksData]);

  // Filter tabs to only show those with tasks
  const visibleTabs = useMemo(() => {
    return tabs.filter(tab => getTaskCount(tab.key) > 0);
  }, [getTaskCount]);

  // Redirect to "all" if current tab becomes empty
  useEffect(() => {
    if (!isLoading && activeTab !== "all" && getTaskCount(activeTab) === 0) {
      setActiveTab("all");
    }
  }, [activeTab, isLoading, getTaskCount]);

  // Intersection observer for infinite scroll
  useEffect(() => {
    if (!loadMoreRef.current || !hasMore) return;
    const observer = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) {
        setDisplayCount(prev => prev + 20);
      }
    }, {
      threshold: 0.1
    });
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
    return <div className="min-h-screen pb-20 bg-background max-w-[375px] md:max-w-3xl mx-auto">
        <div className="bg-primary-solid px-3 py-3 border-b border-border">
          <h1 className="text-lg font-semibold">My Tasks</h1>
        </div>
        <div className="p-4">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>Failed to load tasks. Please try refreshing the page.</AlertDescription>
          </Alert>
        </div>
        <BottomNav />
      </div>;
  }
  return <>
      <SidebarNav />
      <div ref={scrollableRef} className="min-h-screen bg-background flex flex-col w-full max-w-[100vw] sm:max-w-xl md:max-w-3xl lg:max-w-none mx-auto pb-20 lg:pb-6 lg:pl-64 lg:px-8">
      <PullToRefreshIndicator isPulling={isPulling} isRefreshing={isRefreshing} pullDistance={pullDistance} threshold={threshold} />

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
      <div className="px-1 py-3 border-b border-border">
        <ScrollArea className="w-full whitespace-nowrap">
          <div className="flex gap-2">
            <Badge variant={activeTab === "all" ? "default" : "outline"} className="cursor-pointer rounded-full px-3 py-1.5 text-xs hover:bg-primary/10 transition-colors" onClick={() => setActiveTab("all")}>
              All ({getTaskCount("all")})
            </Badge>
            {visibleTabs.map((tab, index) => {
            const count = getTaskCount(tab.key);
            const Icon = tab.icon;
            return <Badge 
              key={tab.key} 
              variant={activeTab === tab.key ? "default" : "outline"} 
              className="cursor-pointer rounded-full px-3 py-1.5 text-xs hover:bg-primary/10 transition-colors animate-scale-in"
              style={{ animationDelay: `${index * 50}ms` }}
              onClick={() => setActiveTab(tab.key)}
            >
                  <Icon className="w-3.5 h-3.5 mr-1.5" />
                  {tab.label} ({count})
                </Badge>;
          })}
          </div>
          <ScrollBar orientation="horizontal" className="hidden" />
        </ScrollArea>
      </div>

      {/* Task List */}
      <div className="px-3 py-4 md:py-6">
        {isPageLoading ? (
          <MyTasksCardListSkeleton count={6} />
        ) : filteredTasks.length === 0 ? (
          <div className="text-center py-12">
            <Clock className="w-12 h-12 mx-auto mb-3 text-muted-foreground/50" />
            <h3 className="text-lg font-semibold mb-1">{searchQuery ? "No matching tasks" : "No tasks found"}</h3>
            <p className="text-sm text-muted-foreground mb-4">
              {searchQuery ? "Try adjusting your search terms" : activeTab === "all" ? "You haven't posted any tasks yet" : `No tasks in "${tabs.find(t => t.key === activeTab)?.label}" status`}
            </p>
            {!searchQuery && activeTab === "all" && <Button onClick={() => navigate("/post-task")}>
                <Plus className="w-4 h-4 mr-2" />
                Post Your First Task
              </Button>}
          </div>
        ) : (
          <>
            <div 
              ref={virtualContainerRef}
              className={cn(
                "lg:grid lg:grid-cols-3 xl:grid-cols-4 lg:gap-4",
                shouldVirtualize ? "relative" : "space-y-3 lg:space-y-0"
              )}
              style={shouldVirtualize ? { height: totalHeight, minHeight: totalHeight } : undefined}
            >
              {visibleTasks.map(({ item: task, index, style }) => {
                if (!task) return null;
                const categoryName = task.service_subcategories?.name || task.category || "Uncategorized";
                const categoryIconName = task.service_subcategories?.icon || "Briefcase";
                const CategoryIcon = getCategoryIcon(categoryIconName);
                const taskerInfo = getTaskerInfo(task);
                const bidCount = task.bid_count ?? (Array.isArray(task.bids) ? task.bids.length : 0);
                const timeAgo = task.created_at ? formatDistanceToNow(new Date(task.created_at), {
                  addSuffix: true
                }) : "";
                const isNew = task.created_at && Date.now() - new Date(task.created_at).getTime() < 24 * 60 * 60 * 1000;
                const acceptedBidAmount = task.accepted_bid_id && task.bids ? task.bids.find((bid: any) => bid?.id === task.accepted_bid_id)?.amount : null;
                
                const displayBudget = formatTaskBudget({
                  budget: task.budget,
                  budget_type: task.budget_type,
                  min_budget: task.min_budget,
                  max_budget: task.max_budget,
                  hourly_rate: task.hourly_rate,
                  estimated_hours: task.estimated_hours,
                }, acceptedBidAmount);
                
                return (
                  <div 
                    key={task.id} 
                    style={shouldVirtualize ? style : undefined}
                    className={shouldVirtualize ? "pb-3" : ""}
                  >
                    <div 
                      className={cn(
                        "p-3 lg:p-5 hover:shadow-elevated hover:border-primary/20 transition-all duration-200 cursor-pointer group relative bg-card rounded-xl border border-border", 
                        task.is_urgent && "border-warning/50", 
                        isNew && !task.is_urgent && "border-green-500/50"
                      )} 
                      onClick={() => navigate(`/tasks/${task.id}`)} 
                      {...prefetchOnHover(task.id)}
                    >
                      {isNew && !task.is_urgent && (
                        <div className="absolute -top-3 -right-1 z-10 animate-fade-in">
                          <Badge className="shrink-0 rounded-full text-[8px] px-1.5 py-0.5 shadow-sm gap-0.5 bg-green-500 hover:bg-green-500 text-white border-green-600 border">
                            <Sparkles className="h-2.5 w-2.5" />
                            New
                          </Badge>
                        </div>
                      )}

                      {task.is_urgent && (
                        <div className="absolute -top-3 -right-1 z-10">
                          <Badge
                            variant="destructive"
                            className="shrink-0 rounded-full text-[8px] px-1.5 py-0.5 shadow-sm gap-0.5 animate-pulse"
                          >
                            <AlertCircle className="h-2.5 w-2.5" />
                            Urgent
                          </Badge>
                        </div>
                      )}

                      <div className="space-y-1.5 lg:space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-sm lg:text-xl leading-tight line-clamp-2 group-hover:text-primary transition-colors">
                              {task.title}
                            </h3>
                          </div>
                          <div className="shrink-0">
                            <span className="font-bold text-base lg:text-xl text-primary">
                              {displayBudget}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 text-xs lg:text-sm">
                          <CategoryIcon className="h-3.5 w-3.5 lg:h-4 lg:w-4 text-primary" />
                          <span className="text-primary/80 font-medium">{categoryName}</span>
                        </div>

                        <p className="text-xs lg:text-base text-muted-foreground line-clamp-2">{task.description}</p>

                        <div className="flex items-center gap-2 lg:gap-3 text-xs lg:text-sm text-muted-foreground">
                          <div className="flex items-center gap-1 lg:gap-1.5">
                            <MapPin className="h-3 w-3 lg:h-4 lg:w-4" />
                            <span className={cn("truncate max-w-[120px] lg:max-w-[180px]", task.location_type === "remote" && "text-primary font-medium")}>
                              {task.location_type === "remote" ? "Remote" : task.location}
                            </span>
                          </div>

                          <div className="flex items-center gap-1 lg:gap-1.5">
                            <Clock className="h-3 w-3 lg:h-4 lg:w-4" />
                            <span className="whitespace-nowrap">{timeAgo}</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between mt-1 lg:mt-2">
                          <div className="flex items-center gap-1.5 lg:gap-2">
                            <TaskStatusBadge status={task.status} size="sm" />
                            {bidCount > 0 && <span className="text-xs lg:text-sm font-medium text-primary whitespace-nowrap">
                                {bidCount} {bidCount === 1 ? "bid" : "bids"}
                              </span>}
                          </div>
                          {task.profiles && <Avatar className="h-7 w-7 lg:h-9 lg:w-9">
                              <AvatarImage src={task.profiles.avatar_url || ""} alt={`${task.profiles.first_name} ${task.profiles.last_name}`} />
                              <AvatarFallback className="text-xs lg:text-sm">
                                {task.profiles.first_name?.[0]}
                                {task.profiles.last_name?.[0]}
                              </AvatarFallback>
                            </Avatar>}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Load more trigger */}
            {!shouldVirtualize && (
              <div ref={loadMoreRef} className="py-6 text-center">
                {hasMore ? <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto" /> : visibleTasks.length > 0 && <p className="text-sm text-muted-foreground">No more tasks</p>}
              </div>
            )}
            
            {shouldVirtualize && filteredTasks.length > 0 && (
              <div className="py-6 text-center">
                <p className="text-sm text-muted-foreground">Showing {filteredTasks.length} tasks</p>
              </div>
            )}
          </>
        )}
      </div>

      {/* Floating Action Button */}
      <button 
        onClick={() => navigate('/post-task-options')} 
        className={cn(
          "fixed right-4 bottom-[88px] w-12 h-12 rounded-full gradient-primary border border-border flex items-center justify-center shadow-lg active:scale-95 transition-all duration-300 z-40 lg:hidden",
          isFabVisible ? "translate-y-0 opacity-100" : "translate-y-20 opacity-0"
        )}
      >
        <Plus className="w-5 h-5 text-primary-foreground" />
      </button>

      <BottomNav />

      {/* Review Sheet */}
      {reviewTaskData && (
        <ReviewSheet
          open={reviewSheetOpen}
          onOpenChange={setReviewSheetOpen}
          taskId={reviewTaskData.taskId}
          taskTitle={reviewTaskData.taskTitle}
          tasker={reviewTaskData.tasker}
          onComplete={() => setReviewTaskData(null)}
        />
      )}
    </div>
  </>;
}