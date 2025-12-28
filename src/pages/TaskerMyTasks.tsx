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
import {
  Search,
  Sparkles,
  Clock,
  DollarSign,
  Play,
  Wrench,
  CheckCircle2,
  CheckCheck,
  AlertCircle,
  Compass,
  Loader2,
  MapPin,
  Briefcase,
  AlertOctagon,
  AlertTriangle,
} from "lucide-react";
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

type TabKey =
  | "pending_bids"
  | "awaiting_payment"
  | "ready_to_start"
  | "active_work"
  | "awaiting_approval"
  | "completed"
  | "disputed"
  | "amendment_requested";

interface TabConfig {
  key: TabKey;
  label: string;
  icon: React.ComponentType<{
    className?: string;
  }>;
}

const tabs: TabConfig[] = [
  {
    key: "pending_bids",
    label: "Bids Submitted",
    icon: Clock,
  },
  {
    key: "awaiting_payment",
    label: "Awaiting Payment",
    icon: DollarSign,
  },
  {
    key: "ready_to_start",
    label: "Ready to Start",
    icon: Play,
  },
  {
    key: "active_work",
    label: "Active Work",
    icon: Wrench,
  },
  {
    key: "awaiting_approval",
    label: "Awaiting Approval",
    icon: CheckCircle2,
  },
  {
    key: "disputed",
    label: "Disputed",
    icon: AlertOctagon,
  },
  {
    key: "amendment_requested",
    label: "Amendments",
    icon: AlertTriangle,
  },
  {
    key: "completed",
    label: "Completed",
    icon: CheckCheck,
  },
];

// Map URL filter params to tab keys
const filterToTabMap: Record<string, TabKey | "all"> = {
  assigned: "ready_to_start",
  funded: "ready_to_start",
  in_progress: "active_work",
  disputed: "disputed",
  amendment_requested: "amendment_requested",
};

export default function TaskerMyTasks() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, loading: authLoading } = useAuth();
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

  // Get initial tab from URL tab or filter param
  const tabParam = searchParams.get("tab") as TabKey | null;
  const filterParam = searchParams.get("filter");
  const initialTab = tabParam && tabs.some(t => t.key === tabParam)
    ? tabParam
    : filterParam
      ? filterToTabMap[filterParam] || "all"
      : "all";

  const [activeTab, setActiveTab] = useState<TabKey | "all">(initialTab);
  const [searchQuery, setSearchQuery] = useState("");

  // Update tab when URL tab or filter param changes - delay clearing to prevent race condition
  useEffect(() => {
    if (hasProcessedParams.current) return;
    
    const tabParam = searchParams.get("tab") as TabKey | null;
    const filterParam = searchParams.get("filter");
    
    if (tabParam && tabs.some(t => t.key === tabParam)) {
      setActiveTab(tabParam);
      hasProcessedParams.current = true;
      // Delay clearing params until after state is set
      setTimeout(() => {
        setSearchParams({}, { replace: true });
      }, 0);
    } else if (filterParam) {
      const mappedTab = filterToTabMap[filterParam];
      if (mappedTab) {
        setActiveTab(mappedTab);
      }
      hasProcessedParams.current = true;
      setTimeout(() => {
        setSearchParams({}, { replace: true });
      }, 0);
    }
  }, [searchParams, setSearchParams]);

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
      case "disputed":
        return tasksData.taskerDisputed || [];
      case "amendment_requested":
        return tasksData.taskerAmendmentRequested || [];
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
      const title = task.title?.toLowerCase() || "";
      const description = task.description?.toLowerCase() || "";
      const categoryName = task.service_subcategories?.name?.toLowerCase() || task.category?.toLowerCase() || "";
      const budget = task.budget?.toString() || "";
      const clientName = task.profiles
        ? `${task.profiles.first_name || ""} ${task.profiles.last_name || ""}`.toLowerCase()
        : "";
      return (
        title.includes(query) ||
        description.includes(query) ||
        categoryName.includes(query) ||
        budget.includes(query) ||
        clientName.includes(query)
      );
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
    estimatedItemHeight: 180,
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

  // Intersection observer for infinite scroll
  useEffect(() => {
    if (!loadMoreRef.current || !hasMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setDisplayCount((prev) => prev + 20);
        }
      },
      { threshold: 0.1 },
    );

    observer.observe(loadMoreRef.current);

    return () => observer.disconnect();
  }, [hasMore]);
  const getTaskCount = useCallback((tabKey: TabKey | "all") => {
    if (!tasksData) return 0;
    switch (tabKey) {
      case "all":
        return tasksData.all?.length || 0;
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
      case "disputed":
        return tasksData.taskerDisputed?.length || 0;
      case "amendment_requested":
        return tasksData.taskerAmendmentRequested?.length || 0;
      case "completed":
        return tasksData.taskerCompleted?.length || 0;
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
  const getMyBidForTask = (task: any) => {
    if (!task.bids || !Array.isArray(task.bids) || !user?.id) return null;
    return task.bids.find((bid: any) => bid?.tasker_id === user.id);
  };
  const getClientInfo = (task: any) => {
    if (!task.profiles) return null;
    return {
      name: `${task.profiles.first_name || ""} ${task.profiles.last_name || ""}`.trim() || "User",
      avatar: task.profiles.avatar_url,
    };
  };
  if (error) {
    return (
      <div className="min-h-screen pb-20 bg-background">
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
      </div>
    );
  }
  return (
    <>
      <SidebarNav />
      <div
        ref={scrollableRef}
        className="min-h-screen bg-background flex flex-col w-full max-w-[100vw] sm:max-w-xl md:max-w-3xl lg:max-w-none mx-auto pb-20 lg:pb-6 lg:pl-64 lg:px-8"
      >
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
              className="pl-10 pr-10 py-2 bg-card border-border rounded-full"
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-muted-foreground" />
          </div>
        </div>
      </div>

      {/* Quick Filter Badges */}
      <div className="px-[9px] py-3 border-b border-border">
        <ScrollArea className="w-full whitespace-nowrap">
          <div className="flex gap-2">
            <Badge
              variant={activeTab === "all" ? "default" : "outline"}
              className="cursor-pointer rounded-full px-3 py-1.5 text-xs hover:bg-primary/10 transition-colors"
              onClick={() => setActiveTab("all")}
            >
              All ({getTaskCount("all")})
            </Badge>
            {visibleTabs.map((tab, index) => {
              const count = getTaskCount(tab.key);
              const Icon = tab.icon;
              return (
                <Badge
                  key={tab.key}
                  variant={activeTab === tab.key ? "default" : "outline"}
                  className="cursor-pointer rounded-full px-3 py-1.5 text-xs hover:bg-primary/10 transition-colors animate-scale-in"
                  style={{ animationDelay: `${index * 50}ms` }}
                  onClick={() => setActiveTab(tab.key)}
                >
                  <Icon className="w-3.5 h-3.5 mr-1.5" />
                  {tab.label} ({count})
                </Badge>
              );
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
              {searchQuery
                ? "Try adjusting your search terms"
                : activeTab === "all"
                  ? "No tasks available. Browse tasks to place bids."
                  : `No tasks in "${tabs.find((t) => t.key === activeTab)?.label}" status`}
            </p>
              {!searchQuery && activeTab === "all" && (
              <Button onClick={() => navigate("/discover")}>
                <Compass className="w-4 h-4 mr-2" />
                Browse Tasks
              </Button>
            )}
          </div>
        ) : (
          <>
            <div 
              ref={virtualContainerRef}
              className={cn(
                "flex flex-col gap-3 lg:grid lg:grid-cols-3 xl:grid-cols-4 lg:gap-4",
                shouldVirtualize && "relative"
              )}
              style={shouldVirtualize ? { height: totalHeight, minHeight: totalHeight } : undefined}
            >
              {visibleTasks.map(({ item: task, index, style }) => {
                if (!task) return null;
                const categoryName = task.service_subcategories?.name || task.category || "Uncategorized";
                const categoryIconName = task.service_subcategories?.icon || "Briefcase";
                const CategoryIcon = getCategoryIcon(categoryIconName);
                const myBid = getMyBidForTask(task);
                const acceptedBidAmount =
                  task.accepted_bid_id && Array.isArray(task.bids)
                    ? task.bids.find((bid: any) => bid?.id === task.accepted_bid_id)?.amount ?? null
                    : null;

                const displayBudget = formatTaskBudget(
                  {
                    budget: task.budget,
                    budget_type: task.budget_type,
                    min_budget: task.min_budget,
                    max_budget: task.max_budget,
                    hourly_rate: task.hourly_rate,
                    estimated_hours: task.estimated_hours,
                  },
                  acceptedBidAmount,
                );

                const bidCount = task.bid_count ?? (Array.isArray(task.bids) ? task.bids.length : 0);
                const isRecommended = false;
                const showProgress = task.status === "in_progress" || task.status === "awaiting_review";
                const progressValue = task.status === "awaiting_review" ? 85 : 50;
                const timeAgo = task.created_at
                  ? formatDistanceToNow(new Date(task.created_at), { addSuffix: true })
                  : "";
                const location = task.location || "Not specified";
                const isRemote = task.location_type === "remote";
                const isNew = task.created_at && Date.now() - new Date(task.created_at).getTime() < 24 * 60 * 60 * 1000;

                return (
                  <div
                    key={task.id}
                    style={shouldVirtualize ? style : undefined}
                  >
                    <div
                      className={cn(
                        "p-3 hover:shadow-elevated hover:border-primary/20 transition-all duration-200 cursor-pointer group relative bg-card rounded-xl border border-border",
                        task.is_urgent && "border-warning/50",
                      )}
                      onClick={() => navigate(`/tasks/${task.id}`)}
                      {...prefetchOnHover(task.id)}
                    >
                      {/* New Badge - top right when no urgent */}
                      {isNew && !task.is_urgent && (
                        <div className="absolute -top-3 -right-1 z-10 animate-fade-in">
                          <Badge className="shrink-0 rounded-full text-[8px] px-1.5 py-0.5 shadow-sm gap-0.5 bg-green-500 hover:bg-green-500 text-white border-green-600 border">
                            <Sparkles className="h-2.5 w-2.5" />
                            New
                          </Badge>
                        </div>
                      )}

                      {/* Urgent Indicator - top right */}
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

                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-sm leading-tight line-clamp-2 group-hover:text-primary transition-colors">
                              {task.title}
                            </h3>
                          </div>
                          <div className="shrink-0">
                            <span className="font-bold text-base text-primary">{displayBudget}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 text-xs">
                          <CategoryIcon className="h-3.5 w-3.5 text-primary" />
                          <span className="text-primary/80 font-medium">{categoryName}</span>
                        </div>

                        <p className="text-xs text-muted-foreground line-clamp-2">{task.description}</p>

                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            <span className={cn("truncate max-w-[120px]", isRemote && "text-primary font-medium")}>
                              {isRemote ? "Remote" : location}
                            </span>
                          </div>

                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            <span className="whitespace-nowrap">{timeAgo}</span>
                          </div>
                        </div>

                        {/* Progress bar for active tasks - only adds space when shown */}
                        {showProgress && (
                          <div className="space-y-0.5">
                            <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                              <span>Progress</span>
                              <span>{progressValue}%</span>
                            </div>
                            <Progress value={progressValue} className="h-1" />
                          </div>
                        )}

                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5">
                            {!isRecommended && <TaskStatusBadge status={task.status} size="sm" />}
                            {!isRecommended && bidCount > 0 && (
                              <span className="text-xs font-medium text-primary whitespace-nowrap">
                                {bidCount} {bidCount === 1 ? "bid" : "bids"}
                              </span>
                            )}
                          </div>
                          {task.profiles && (
                            <Avatar className="h-7 w-7">
                              <AvatarImage
                                src={task.profiles.avatar_url || ""}
                                alt={`${task.profiles.first_name} ${task.profiles.last_name}`}
                              />
                              <AvatarFallback className="text-xs">
                                {task.profiles.first_name?.[0]}
                                {task.profiles.last_name?.[0]}
                              </AvatarFallback>
                            </Avatar>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Load more trigger */}
            <div ref={loadMoreRef} className="py-6 text-center">
              {hasMore ? (
                <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto" />
              ) : (
                visibleTasks.length > 0 && <p className="text-sm text-muted-foreground">No more tasks</p>
              )}
            </div>
          </>
        )}
      </div>

      {/* FAB */}
      <button
        onClick={() => navigate("/discover")}
        className="fixed bottom-20 right-4 w-14 h-14 bg-primary text-primary-foreground rounded-full shadow-lg flex items-center justify-center hover:scale-105 transition-transform z-20"
      >
        <Search className="w-6 h-6" />
      </button>

      <BottomNav />
      </div>
    </>
  );
}
