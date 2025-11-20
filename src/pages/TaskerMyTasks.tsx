import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { BottomNav } from "@/components/BottomNav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { Search, Sparkles, Clock, DollarSign, Play, Wrench, CheckCircle2, CheckCheck, AlertCircle, Compass } from "lucide-react";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useAuth } from "@/contexts/AuthContext";
import { useMyTasks } from "@/hooks/useMyTasks";
import { TaskStatusBadge } from "@/components/task/TaskStatusBadge";
import { formatDistanceToNow } from "date-fns";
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
    error
  } = useMyTasks(user?.id);
  const [activeTab, setActiveTab] = useState<TabKey | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 20;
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
      const categoryName = task.service_subcategories?.description?.toLowerCase() || task.category?.toLowerCase() || '';
      const budget = task.budget?.toString() || '';
      const clientName = task.profiles ? `${task.profiles.first_name || ''} ${task.profiles.last_name || ''}`.toLowerCase() : '';
      return title.includes(query) || description.includes(query) || categoryName.includes(query) || budget.includes(query) || clientName.includes(query);
    });
  }, [getFilteredTasks, searchQuery]);
  
  // Calculate pagination
  const totalPages = Math.ceil(filteredTasks.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const paginatedTasks = filteredTasks.slice(startIndex, endIndex);
  
  // Reset to page 1 when filters change
  useMemo(() => {
    setCurrentPage(1);
  }, [filteredTasks.length, activeTab]);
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
  return <div className="min-h-screen pb-20 bg-background">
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
      <div className="px-4 py-3 border-b border-border">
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
      <div className="px-4 py-4 space-y-3">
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
          </div> : paginatedTasks.map((task: any) => {
        if (!task) return null;
        const categoryName = task.service_subcategories?.description || task.category || 'Uncategorized';
        const clientInfo = getClientInfo(task);
        const myBid = getMyBidForTask(task);
        const bidCount = task.bid_count ?? (Array.isArray(task.bids) ? task.bids.length : 0);
        const isRecommended = activeTab === "recommended";
        return <div key={task.id} className="bg-card rounded-lg border border-border overflow-hidden hover:shadow-md transition-shadow cursor-pointer" onClick={() => navigate(`/tasks/${task.id}`)}>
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
                        {task.is_urgent && <Badge variant="destructive" className="text-xs">
                            Urgent
                          </Badge>}
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      {myBid ? <>
                          <p className="font-bold text-primary">R{myBid.amount}</p>
                          <p className="text-xs text-muted-foreground">Your bid</p>
                        </> : <>
                          <p className="font-bold text-primary">R{task.budget}</p>
                          <p className="text-xs text-muted-foreground">
                            {task.budget_type || 'Fixed'}
                          </p>
                        </>}
                    </div>
                  </div>

                  {/* Meta info */}
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {task.created_at && formatDistanceToNow(new Date(task.created_at), {
                  addSuffix: true
                })}
                    </div>
                    {!isRecommended && bidCount > 0 && <span className="font-medium text-primary">
                        {bidCount} bid{bidCount !== 1 ? 's' : ''}
                      </span>}
                  </div>

                  {/* Client info for assigned tasks */}
                  {clientInfo && !isRecommended && <div className="flex items-center gap-2 p-2 bg-muted rounded-lg">
                      <Avatar className="w-8 h-8">
                        <AvatarImage src={clientInfo.avatar || undefined} />
                        <AvatarFallback>{clientInfo.name[0]}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium">{clientInfo.name}</p>
                        <p className="text-xs text-muted-foreground">Client</p>
                      </div>
                    </div>}

                  {/* Escrow progress for active work */}
                  {(task.status === 'in_progress' || task.status === 'awaiting_review') && <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">Task Progress</span>
                        <span className="font-medium">
                          {task.status === 'awaiting_review' ? '85%' : '50%'}
                        </span>
                      </div>
                      <Progress value={task.status === 'awaiting_review' ? 85 : 50} className="h-1.5" />
                      <p className="text-xs text-muted-foreground">
                        {task.status === 'awaiting_review' ? 'Awaiting client approval for payment release.' : 'Task in progress. Keep client updated.'}
                      </p>
                    </div>}

                  {/* Bid status for pending bids */}
                  {myBid && myBid.status === 'pending' && <div className="p-2 bg-muted rounded-lg">
                      <p className="text-xs text-muted-foreground">
                        Bid submitted • {myBid.eta_days} day{myBid.eta_days !== 1 ? 's' : ''} ETA
                      </p>
                    </div>}
                </div>
              </div>;
      })}
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex justify-center pt-4 px-4 pb-4">
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious 
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  className={currentPage === 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                />
              </PaginationItem>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let pageNum;
                if (totalPages <= 5) {
                  pageNum = i + 1;
                } else if (currentPage <= 3) {
                  pageNum = i + 1;
                } else if (currentPage >= totalPages - 2) {
                  pageNum = totalPages - 4 + i;
                } else {
                  pageNum = currentPage - 2 + i;
                }
                return (
                  <PaginationItem key={pageNum}>
                    <PaginationLink
                      onClick={() => setCurrentPage(pageNum)}
                      isActive={currentPage === pageNum}
                      className="cursor-pointer"
                    >
                      {pageNum}
                    </PaginationLink>
                  </PaginationItem>
                );
              })}
              <PaginationItem>
                <PaginationNext 
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  className={currentPage === totalPages ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      )}

      {/* FAB */}
      <button onClick={() => navigate('/discover')} className="fixed bottom-20 right-4 w-14 h-14 bg-primary text-primary-foreground rounded-full shadow-lg flex items-center justify-center hover:scale-105 transition-transform z-20">
        <Search className="w-6 h-6" />
      </button>

      <BottomNav />
    </div>;
}