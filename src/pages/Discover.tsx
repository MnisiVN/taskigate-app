import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useServiceCategories } from "@/hooks/useServiceCategories";
import { useOpenTasks } from "@/hooks/useTasks";
import { useTaskSearch } from "@/hooks/useTaskSearch";
import { useRecommendedTasks } from "@/hooks/useRecommendedTasks";
import { useAuth } from "@/contexts/AuthContext";
import { TaskCard } from "@/components/TaskCard";
import { getCategoryIcon } from "@/lib/iconMapping";
import { BottomNav } from "@/components/BottomNav";
import { SidebarNav } from "@/components/layout/SidebarNav";
import { CategoryMultiSelect } from "@/components/browse/CategoryMultiSelect";
import { SubcategoryMultiSelect } from "@/components/browse/SubcategoryMultiSelect";
import { CategorySkeleton, TaskListSkeleton } from "@/components/discover/DiscoverSkeleton";
import { NewTasksNotification } from "@/components/NewTasksNotification";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { Search, Mic, SlidersHorizontal, TrendingUp, Sparkles, Clock, Wifi, Plus, Calendar, MapPin, ArrowDown, ArrowUp, Loader2, Mail, Target } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useMemo, useState, useRef, useEffect } from "react";
import { Clock as HistoryIcon, TrendingUp as TrendingIcon, X } from "lucide-react";

interface LocationState {
  filterCategoryId?: number;
  filterCategoryName?: string;
  focusSearch?: boolean;
  filterRecommended?: boolean;
}

export default function Discover() {
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = location.state as LocationState | null;
  
  const {
    user,
    profile
  } = useAuth();
  const {
    data: categories = [],
    isLoading: categoriesLoading
  } = useServiceCategories();
  const {
    tasks,
    loading: tasksLoading,
    refetch
  } = useOpenTasks();
  const {
    filters,
    filteredTasks,
    updateFilter,
    clearFilters,
    activeFiltersCount
  } = useTaskSearch(tasks, profile?.location, user?.id);

  // Get recommended tasks with proper scoring (only when user is tasker)
  const {
    data: recommendedTasks,
    isLoading: recommendedLoading
  } = useRecommendedTasks(profile?.role === 'tasker' ? user?.id : null);

  // Fetch user's bids to check which tasks they've already bid on
  const { data: userBidTaskIds = [] } = useQuery({
    queryKey: ["user-bid-task-ids", user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from("bids")
        .select("task_id")
        .eq("tasker_id", user.id);
      if (error) throw error;
      return data?.map(b => b.task_id) || [];
    },
    enabled: !!user?.id,
    staleTime: 1000 * 60 * 2,
  });

  // Create a Set for O(1) lookup
  const userBidTaskIdSet = useMemo(() => new Set(userBidTaskIds), [userBidTaskIds]);

  // Track selected categories and subcategories for multi-select
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedSubcategories, setSelectedSubcategories] = useState<string[]>([]);

  // Search mode state
  const [isSearchMode, setIsSearchMode] = useState(locationState?.focusSearch || false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  
  // Search history (stored in localStorage)
  const [searchHistory, setSearchHistory] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('taskSearchHistory');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Suggested searches
  const suggestedSearches = [
    'Plumber', 'Electrician', 'Cleaner', 'Painter', 'Carpenter',
    'Gardener', 'Handyman', 'Moving', 'Appliance repair', 'Pool cleaning'
  ];

  // Focus search input when entering search mode
  useEffect(() => {
    if (isSearchMode && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isSearchMode]);

  // Clear focusSearch state after using it
  useEffect(() => {
    if (locationState?.focusSearch) {
      setIsSearchMode(true);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [locationState?.focusSearch]);

  // Apply category filter from navigation state
  useEffect(() => {
    if (locationState?.filterCategoryName) {
      setSelectedCategories([locationState.filterCategoryName]);
      // Filter by category name since tasks store category name in the 'category' field
      updateFilter('searchQuery', locationState.filterCategoryName);
      setIsSearchMode(false);
      // Clear the state so refreshing doesn't re-apply filter
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [locationState?.filterCategoryName]);

  // Handle URL query params (e.g., ?filter=recommended)
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const filterParam = params.get('filter');
    if (filterParam === 'recommended') {
      handleQuickFilter('recommended');
      // Clear the query param
      navigate(location.pathname, { replace: true });
    }
  }, [location.search]);

  // Save search to history
  const saveSearchToHistory = (query: string) => {
    if (!query.trim()) return;
    const newHistory = [query, ...searchHistory.filter(h => h !== query)].slice(0, 10);
    setSearchHistory(newHistory);
    localStorage.setItem('taskSearchHistory', JSON.stringify(newHistory));
  };

  // Handle search submission
  const handleSearchSubmit = (query: string) => {
    saveSearchToHistory(query);
    setIsSearchMode(false);
  };

  // Clear a single history item
  const removeFromHistory = (item: string) => {
    const newHistory = searchHistory.filter(h => h !== item);
    setSearchHistory(newHistory);
    localStorage.setItem('taskSearchHistory', JSON.stringify(newHistory));
  };

  // Clear all history
  const clearHistory = () => {
    setSearchHistory([]);
    localStorage.removeItem('taskSearchHistory');
  };

  // Infinite scroll state
  const [displayCount, setDisplayCount] = useState(20);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  // Track new tasks for notification
  const [lastKnownTaskCount, setLastKnownTaskCount] = useState<number | null>(null);
  const [newTasksCount, setNewTasksCount] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Detect new tasks
  useEffect(() => {
    if (tasks.length > 0) {
      if (lastKnownTaskCount === null) {
        setLastKnownTaskCount(tasks.length);
      } else if (tasks.length > lastKnownTaskCount) {
        setNewTasksCount(tasks.length - lastKnownTaskCount);
      }
    }
  }, [tasks.length, lastKnownTaskCount]);

  const handleRefreshForNewTasks = async () => {
    setIsRefreshing(true);
    await refetch();
    setNewTasksCount(0);
    setLastKnownTaskCount(tasks.length);
    setIsRefreshing(false);
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Track active quick filter
  const [activeQuickFilter, setActiveQuickFilter] = useState<string | null>(null);

  // Determine which tasks to display - use recommended tasks when that filter is active
  const displayedTasks = useMemo(() => {
    if (activeQuickFilter === 'recommended' && profile?.role === 'tasker' && recommendedTasks) {
      return recommendedTasks as any[];
    }
    return filteredTasks;
  }, [activeQuickFilter, profile?.role, recommendedTasks, filteredTasks]);

  // Get visible tasks
  const visibleTasks = useMemo(() => {
    return displayedTasks.slice(0, displayCount);
  }, [displayedTasks, displayCount]);
  const hasMore = displayCount < displayedTasks.length;

  // Reset display count when filters change
  useMemo(() => {
    setDisplayCount(20);
  }, [displayedTasks.length]);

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

  const handleQuickFilter = (filterType: string) => {
    // If clicking the same filter, deactivate it
    if (activeQuickFilter === filterType) {
      setActiveQuickFilter(null);
      clearFilters();
      return;
    }
    clearFilters();
    setActiveQuickFilter(filterType);
    switch (filterType) {
      case 'nearYou':
        updateFilter('sortBy', 'closest');
        break;
      case 'trending':
        updateFilter('sortBy', 'popular');
        break;
      case 'new':
        updateFilter('sortBy', 'newest');
        break;
      case 'urgent':
        updateFilter('sortBy', 'recommended');
        updateFilter('isUrgent', true);
        break;
      case 'remote':
        updateFilter('sortBy', 'recommended');
        updateFilter('locationType', 'remote');
        break;
      case 'invited':
        updateFilter('sortBy', 'recommended');
        updateFilter('invitedOnly', true);
        break;
      case 'recommended':
        updateFilter('sortBy', 'recommended');
        break;
    }
  };
  const isQuickFilterActive = (filterType: string) => {
    return activeQuickFilter === filterType;
  };
  return <>
      <SidebarNav />
      <div className="min-h-screen pb-20 lg:pb-6 bg-background lg:pl-64">
      <NewTasksNotification count={newTasksCount} onRefresh={handleRefreshForNewTasks} isRefreshing={isRefreshing} />
      
      {/* Header with Search & Filters - Full Width */}
      <div className="bg-primary-solid px-3 py-3 flex flex-col gap-2.5 border-b border-border sticky top-0 z-20">
        <div className="max-w-[375px] md:max-w-3xl lg:max-w-none lg:px-8 mx-auto w-full flex items-center gap-2">
          <div className="flex-1 relative">
            <Input 
              ref={searchInputRef}
              type="search" 
              placeholder="Search tasks, services, locations..." 
              value={filters.searchQuery} 
              onChange={e => updateFilter('searchQuery', e.target.value)} 
              onFocus={() => setIsSearchMode(true)}
              onBlur={() => {
                // Delay to allow clicking on suggestions
                setTimeout(() => {
                  if (!filters.searchQuery) {
                    setIsSearchMode(false);
                  }
                }, 200);
              }}
              onKeyDown={e => {
                if (e.key === 'Enter' && filters.searchQuery) {
                  handleSearchSubmit(filters.searchQuery);
                  searchInputRef.current?.blur();
                }
                if (e.key === 'Escape') {
                  setIsSearchMode(false);
                  searchInputRef.current?.blur();
                }
              }}
              className="pl-10 pr-10 bg-card border-border rounded-2xl" 
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-muted-foreground" />
            {filters.searchQuery ? (
              <button 
                onClick={() => {
                  updateFilter('searchQuery', '');
                  searchInputRef.current?.focus();
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2"
              >
                <X className="w-[18px] h-[18px] text-muted-foreground" />
              </button>
            ) : (
              <Mic className="absolute right-3 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-muted-foreground" />
            )}
          </div>
          
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="relative rounded-xl">
                <SlidersHorizontal className="w-[18px] h-[18px]" />
                {activeFiltersCount > 0 && <Badge variant="destructive" className="absolute -top-1 -right-1 h-4 w-4 p-0 flex items-center justify-center text-[10px]">
                    {activeFiltersCount}
                  </Badge>}
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto">
              <SheetHeader>
                <SheetTitle>Filters</SheetTitle>
              </SheetHeader>
              
              <div className="space-y-6 mt-6">
                {/* Category */}
                <div>
                  <Label className="mb-3 block text-sm font-semibold">Category</Label>
                  <CategoryMultiSelect categories={categories} selectedCategories={selectedCategories} onApply={cats => {
                  setSelectedCategories(cats);
                  if (cats.length > 0) {
                    updateFilter('categorySlug', cats[0]);
                  } else {
                    updateFilter('categorySlug', '');
                  }
                }} />
                </div>

                {/* Location */}
                <div>
                  <Label className="mb-3 block text-sm font-semibold">Location</Label>
                  <Select value={filters.location || "all"} onValueChange={value => updateFilter('location', value === "all" ? "" : value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Any location" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Any location</SelectItem>
                      <SelectItem value="johannesburg">Johannesburg</SelectItem>
                      <SelectItem value="cape town">Cape Town</SelectItem>
                      <SelectItem value="durban">Durban</SelectItem>
                      <SelectItem value="pretoria">Pretoria</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Price Range */}
                <div>
                  <Label className="mb-3 block text-sm font-semibold">
                    Price Range: {filters.minBudget === 0 && filters.maxBudget === 100000 ? 'Any price' : `R${filters.minBudget} - R${filters.maxBudget}`}
                  </Label>
                  <Slider min={0} max={100000} step={1000} value={[filters.minBudget, filters.maxBudget]} onValueChange={([min, max]) => {
                  updateFilter('minBudget', min);
                  updateFilter('maxBudget', max);
                }} className="mt-2" />
                </div>

                {/* Other Filters */}
                <div>
                  <Label className="mb-3 block text-sm font-semibold">Other Filters</Label>
                  
                  <div className="space-y-4">
                    <div className="flex items-center justify-between space-x-2">
                      <div className="flex-1">
                        <Label htmlFor="available-only" className="font-normal cursor-pointer">
                          Available tasks only
                        </Label>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Hide tasks that are already assigned
                        </p>
                      </div>
                      <Switch id="available-only" checked={filters.availableTasksOnly} onCheckedChange={checked => updateFilter('availableTasksOnly', checked)} />
                    </div>

                    <div className="flex items-center justify-between space-x-2">
                      <div className="flex-1">
                        <Label htmlFor="no-bids" className="font-normal cursor-pointer">
                          Tasks with no bids only
                        </Label>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Hide tasks that have bids
                        </p>
                      </div>
                      <Switch id="no-bids" checked={filters.tasksWithNoBids} onCheckedChange={checked => updateFilter('tasksWithNoBids', checked)} />
                    </div>
                  </div>
                </div>

                {/* Sort By */}
                <div>
                  <Label className="mb-3 block text-sm font-semibold">Sort By</Label>
                  <RadioGroup value={filters.sortBy} onValueChange={(value: any) => updateFilter('sortBy', value)}>
                    <div className="flex items-center space-x-2 py-2">
                      <RadioGroupItem value="recommended" id="recommended" />
                      <Label htmlFor="recommended" className="font-normal cursor-pointer flex items-center gap-2">
                        <TrendingUp className="h-4 w-4" />
                        Recommended
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2 py-2">
                      <RadioGroupItem value="newest" id="newest" />
                      <Label htmlFor="newest" className="font-normal cursor-pointer flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        Most recently posted
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2 py-2">
                      <RadioGroupItem value="due_soon" id="due_soon" />
                      <Label htmlFor="due_soon" className="font-normal cursor-pointer flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        Due soon
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2 py-2">
                      <RadioGroupItem value="closest" id="closest" />
                      <Label htmlFor="closest" className="font-normal cursor-pointer flex items-center gap-2">
                        <MapPin className="h-4 w-4" />
                        Closest to me
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2 py-2">
                      <RadioGroupItem value="budget_low" id="budget_low" />
                      <Label htmlFor="budget_low" className="font-normal cursor-pointer flex items-center gap-2">
                        <ArrowDown className="h-4 w-4" />
                        Lowest price
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2 py-2">
                      <RadioGroupItem value="budget_high" id="budget_high" />
                      <Label htmlFor="budget_high" className="font-normal cursor-pointer flex items-center gap-2">
                        <ArrowUp className="h-4 w-4" />
                        Highest price
                      </Label>
                    </div>
                  </RadioGroup>
                </div>

                {/* Clear Filters */}
                {activeFiltersCount > 0 && <Button variant="outline" onClick={clearFilters} className="w-full">
                    Clear All Filters ({activeFiltersCount})
                  </Button>}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      {/* Quick Filter Badges - Hide when in search mode with no query */}
      {!(isSearchMode && !filters.searchQuery) && (
        <div className="border-b border-border">
          <div className="max-w-[375px] md:max-w-3xl lg:max-w-none lg:px-8 mx-auto px-[9px] py-3">
            <ScrollArea className="w-full whitespace-nowrap">
            <div className="flex gap-2">
              <Badge variant={isQuickFilterActive('recommended') ? 'default' : 'outline'} className="cursor-pointer rounded-full px-3 py-1.5 text-xs hover:bg-primary/10 transition-colors" onClick={() => handleQuickFilter('recommended')}>
                <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                Recommended
              </Badge>
              <Badge variant={isQuickFilterActive('nearYou') ? 'default' : 'outline'} className="cursor-pointer rounded-full px-3 py-1.5 text-xs hover:bg-primary/10 transition-colors" onClick={() => handleQuickFilter('nearYou')}>
                <MapPin className="w-3.5 h-3.5 mr-1.5" />
                Near You
              </Badge>
              <Badge variant={isQuickFilterActive('trending') ? 'default' : 'outline'} className="cursor-pointer rounded-full px-3 py-1.5 text-xs hover:bg-primary/10 transition-colors" onClick={() => handleQuickFilter('trending')}>
                <TrendingUp className="w-3.5 h-3.5 mr-1.5" />
                Trending
              </Badge>
              <Badge variant={isQuickFilterActive('new') ? 'default' : 'outline'} className="cursor-pointer rounded-full px-3 py-1.5 text-xs hover:bg-primary/10 transition-colors" onClick={() => handleQuickFilter('new')}>
                <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                New
              </Badge>
              <Badge variant={isQuickFilterActive('urgent') ? 'default' : 'outline'} className="cursor-pointer rounded-full px-3 py-1.5 text-xs hover:bg-primary/10 transition-colors" onClick={() => handleQuickFilter('urgent')}>
                <Clock className="w-3.5 h-3.5 mr-1.5" />
                Urgent
              </Badge>
              <Badge variant={isQuickFilterActive('remote') ? 'default' : 'outline'} className="cursor-pointer rounded-full px-3 py-1.5 text-xs hover:bg-primary/10 transition-colors" onClick={() => handleQuickFilter('remote')}>
                <Wifi className="w-3.5 h-3.5 mr-1.5" />
                Remote
              </Badge>
              <Badge variant={isQuickFilterActive('invited') ? 'default' : 'outline'} className="cursor-pointer rounded-full px-3 py-1.5 text-xs hover:bg-primary/10 transition-colors" onClick={() => handleQuickFilter('invited')}>
                <Mail className="w-3.5 h-3.5 mr-1.5" />
                Invited
              </Badge>
            </div>
            <ScrollBar orientation="horizontal" className="hidden" />
          </ScrollArea>
          </div>
        </div>
      )}


      {/* Search Suggestions - Show when in search mode with no query */}
      {isSearchMode && !filters.searchQuery ? (
        <div className="max-w-[375px] md:max-w-3xl lg:max-w-none lg:px-8 mx-auto py-4 px-3 space-y-6">
          {/* Search History */}
          {searchHistory.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <HistoryIcon className="w-4 h-4" />
                  Recent Searches
                </h3>
                <button 
                  onClick={clearHistory}
                  className="text-xs text-muted-foreground hover:text-foreground"
                >
                  Clear all
                </button>
              </div>
              <div className="space-y-1">
                {searchHistory.map((item, idx) => (
                  <div 
                    key={idx}
                    className="flex items-center justify-between py-2.5 px-3 rounded-xl hover:bg-muted/50 cursor-pointer group"
                    onClick={() => {
                      updateFilter('searchQuery', item);
                      handleSearchSubmit(item);
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <HistoryIcon className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm">{item}</span>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        removeFromHistory(item);
                      }}
                      className="opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="w-4 h-4 text-muted-foreground hover:text-foreground" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Suggested Searches */}
          <div>
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2 mb-3">
              <TrendingIcon className="w-4 h-4" />
              Popular Searches
            </h3>
            <div className="flex flex-wrap gap-2">
              {suggestedSearches.map((suggestion, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    updateFilter('searchQuery', suggestion);
                    handleSearchSubmit(suggestion);
                  }}
                  className="px-3 py-1.5 rounded-full bg-muted hover:bg-muted/80 text-sm transition-colors"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* Tasks Content */
        <div className="max-w-[375px] md:max-w-3xl lg:max-w-none lg:px-8 mx-auto py-4 space-y-6">
          {tasksLoading ? <TaskListSkeleton /> : filteredTasks.length === 0 ? <div className="flex flex-col items-center justify-center py-12 px-[9px]">
              <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-4">
                <Search className="w-10 h-10 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">No tasks found</h3>
              <p className="text-sm text-muted-foreground text-center mb-6">
                Try adjusting your filters or search query
              </p>
              {activeFiltersCount > 0 && <Button variant="outline" onClick={clearFilters}>
                  Clear All Filters
                </Button>}
              {profile?.role === 'client' && <Button onClick={() => navigate('/post-task')} className="mt-4">
                  <Plus className="w-4 h-4 mr-2" />
                  Post a Task
                </Button>}
            </div> : <>
            {/* When filters are active, only show filtered results */}
            {activeFiltersCount > 0 ? <>
                 <div className="space-y-2 px-[9px] lg:grid lg:grid-cols-3 xl:grid-cols-4 lg:gap-4 lg:space-y-0">
                  {visibleTasks.map(task => {
                  const taskCategory = categories.find(cat => cat.slug === task.category_slug);
                  const CategoryIcon = taskCategory ? getCategoryIcon(taskCategory.icon) : undefined;
                  const isNew = new Date().getTime() - new Date(task.created_at).getTime() < 48 * 60 * 60 * 1000;
                  const bidCount = (task as any).bid_count ?? (Array.isArray((task as any).bids) ? (task as any).bids.length : 0);
                  const isInvited = task.preferred_tasker_id === user?.id;
                  const hasUserBid = userBidTaskIdSet.has(task.id);
                  return <div key={task.id} onClick={() => navigate(`/tasks/${task.id}`)}>
                        <TaskCard taskId={task.id} title={task.title} description={task.description} budgetData={{ budget: task.budget, budget_type: task.budget_type, min_budget: task.min_budget, max_budget: task.max_budget, hourly_rate: task.hourly_rate, estimated_hours: task.estimated_hours }} acceptedBidAmount={(task as any).accepted_bid?.amount ?? null} distance={task.location || undefined} category={(task as any).service_subcategories?.name || task.category || 'General'} categorySlug={task.category_slug} categoryIcon={CategoryIcon} urgency={task.is_urgent ? 'urgent' : 'normal'} status={task.status.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())} postedAt={new Date(task.created_at)} image={task.attachments?.[0]} isNew={isNew} bidCount={bidCount} isInvited={isInvited} hasUserBid={hasUserBid} />
                      </div>;
            })}
                </div>
                
                {/* Load more trigger */}
                <div ref={loadMoreRef} className="py-6 text-center">
                  {hasMore ? <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto" /> : visibleTasks.length > 0 && <p className="text-sm text-muted-foreground">No more tasks</p>}
                </div>
              </> : <>
                {/* All Tasks - No sections */}
                <div className="space-y-2">
                  
                  <div className="space-y-2 px-[9px] lg:grid lg:grid-cols-3 xl:grid-cols-4 lg:gap-4 lg:space-y-0">
                    {visibleTasks.map(task => {
                const taskCategory = categories.find(cat => cat.slug === task.category_slug);
                const CategoryIcon = taskCategory ? getCategoryIcon(taskCategory.icon) : undefined;
                const isNew = new Date().getTime() - new Date(task.created_at).getTime() < 48 * 60 * 60 * 1000;
                const bidCount = (task as any).bid_count ?? (Array.isArray((task as any).bids) ? (task as any).bids.length : 0);
                const isInvited = task.preferred_tasker_id === user?.id;
                const hasUserBid = userBidTaskIdSet.has(task.id);
                return <div key={task.id} onClick={() => navigate(`/tasks/${task.id}`)}>
                          <TaskCard taskId={task.id} title={task.title} description={task.description} budgetData={{ budget: task.budget, budget_type: task.budget_type, min_budget: task.min_budget, max_budget: task.max_budget, hourly_rate: task.hourly_rate, estimated_hours: task.estimated_hours }} acceptedBidAmount={(task as any).accepted_bid?.amount ?? null} distance={task.location || undefined} category={(task as any).service_subcategories?.name || task.category || 'General'} categorySlug={task.category_slug} categoryIcon={CategoryIcon} urgency={task.is_urgent ? 'urgent' : 'normal'} status={task.status.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())} postedAt={new Date(task.created_at)} image={task.attachments?.[0]} isNew={isNew} bidCount={bidCount} isInvited={isInvited} hasUserBid={hasUserBid} />
                        </div>;
              })}
                  </div>
                  
                  {/* Load more trigger */}
                  <div ref={loadMoreRef} className="py-6 text-center">
                    {hasMore ? <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto" /> : visibleTasks.length > 0 && <p className="text-sm text-muted-foreground">No more tasks</p>}
                  </div>
                </div>
              </>}

            {/* Post Task CTA for Clients */}
            {profile?.role === 'client' && <div className="px-[9px] pt-2">
                <Button onClick={() => navigate('/post-task')} className="w-full" variant="outline">
                  <Plus className="w-4 h-4 mr-2" />
                  Post Your Own Task
                </Button>
              </div>}
          </>}
        </div>
      )}

      <BottomNav />
    </div>
  </>;
}