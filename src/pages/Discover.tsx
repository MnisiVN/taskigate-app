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
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger, DrawerFooter } from "@/components/ui/drawer";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { LocationAutocomplete } from "@/components/LocationAutocomplete";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { Search, Mic, SlidersHorizontal, TrendingUp, Sparkles, Clock, Wifi, Plus, Calendar, MapPin, ArrowDown, ArrowUp, Loader2, Mail, Target, Star, DollarSign } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useMemo, useState, useRef, useEffect, useCallback } from "react";
import { Clock as HistoryIcon, TrendingUp as TrendingIcon, X } from "lucide-react";
import { useScrollDirection } from "@/hooks/useScrollDirection";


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
  const isFabVisible = useScrollDirection();
  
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

  // Load saved filter preferences from localStorage
  const savedFilters = useMemo(() => {
    try {
      const saved = localStorage.getItem('discoverFilterPreferences');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  }, []);

  // Track selected categories and subcategories for multi-select
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    savedFilters?.selectedCategories || []
  );
  const [selectedSubcategories, setSelectedSubcategories] = useState<string[]>(
    savedFilters?.selectedSubcategories || []
  );

  // Location filter state
  const [filterSuburb, setFilterSuburb] = useState(savedFilters?.filterSuburb || "");
  const [filterCoords, setFilterCoords] = useState<{ lat: number; lng: number } | null>(
    savedFilters?.filterCoords || null
  );
  const [filterDistance, setFilterDistance] = useState(savedFilters?.filterDistance ?? 100);
  const distanceOptions = [5, 10, 15, 25, 50, 100];

  // Save filter preferences to localStorage whenever they change
  useEffect(() => {
    try {
      const saved = localStorage.getItem('discoverFilterPreferences');
      const current = saved ? JSON.parse(saved) : {};
      localStorage.setItem(
        'discoverFilterPreferences',
        JSON.stringify({
          ...current,
          selectedCategories,
          selectedSubcategories,
          filterSuburb,
          filterCoords,
          filterDistance,
        })
      );
    } catch {
      // Ignore storage errors
    }
  }, [selectedCategories, selectedSubcategories, filterSuburb, filterCoords, filterDistance]);

  // Haversine formula to calculate distance between two coordinates in km
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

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

  // Track new tasks for notification (keep list stable; show a refresh CTA instead)
  const [newTasksCount, setNewTasksCount] = useState(0);
  const [freezeCreatedAt, setFreezeCreatedAt] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Subscribe to new task inserts and increment a counter (without auto-showing them in the list)
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('discover-new-tasks')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'tasks' },
        (payload) => {
          const newTask = payload.new as any;

          // Don't count user's own tasks, only count open tasks (the ones Discover cares about)
          if (newTask.client_id !== user.id && newTask.status === 'open') {
            // Freeze at the created_at of the first "new" task so it doesn't appear until refresh
            setFreezeCreatedAt((prev) => prev ?? newTask.created_at ?? new Date().toISOString());
            setNewTasksCount((prev) => prev + 1);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const handleRefreshForNewTasks = async () => {
    setIsRefreshing(true);
    // Unfreeze so the list can include the latest tasks after refresh
    setFreezeCreatedAt(null);
    await refetch();
    setNewTasksCount(0);
    setIsRefreshing(false);
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Track active quick filter
  const [activeQuickFilter, setActiveQuickFilter] = useState<string | null>(null);

  // Clear all filters including localStorage preferences
  const clearAllFilters = useCallback(() => {
    clearFilters();
    setSelectedCategories([]);
    setSelectedSubcategories([]);
    setFilterSuburb("");
    setFilterCoords(null);
    setFilterDistance(100);
    localStorage.removeItem('discoverFilterPreferences');
  }, [clearFilters]);

  // Combined filter count including local filters (distance, categories, subcategories, urgent, no bids)
  const totalActiveFiltersCount = useMemo(() => {
    let count = activeFiltersCount;
    if (selectedCategories.length > 0) count++;
    if (selectedSubcategories.length > 0) count++;
    if (filterCoords && filterDistance !== 100) count++; // Count distance if coords set and not default
    if (filterCoords && filterSuburb) count++; // Count location filter
    if (filters.isUrgent === true) count++; // Count urgent only filter
    if (filters.tasksWithNoBids) count++; // Count no bids yet filter
    return count;
  }, [activeFiltersCount, selectedCategories.length, selectedSubcategories.length, filterCoords, filterDistance, filterSuburb, filters.isUrgent, filters.tasksWithNoBids]);

  // Determine which tasks to display - use recommended tasks when that filter is active
  // Also filter out the user's own tasks and tasks already assigned to them - they should only appear in "My Tasks"
  const displayedTasks = useMemo(() => {
    let result: any[];

    // Start with filtered tasks from useTaskSearch
    result = [...filteredTasks];

    // Filter out user's own tasks and tasks assigned to this tasker
    if (user?.id) {
      result = result.filter(task => {
        // Filter out tasks posted by this user
        if (task.client_id === user.id) return false;
        // Filter out tasks already assigned to this tasker
        if (task.accepted_bid?.tasker_id === user.id) return false;
        return true;
      });
    }

    // When new tasks arrive, keep the current list "frozen" until user taps the CTA
    if (freezeCreatedAt) {
      const freezeTs = new Date(freezeCreatedAt).getTime();
      result = result.filter(task => {
        if (!task.created_at) return true;
        return new Date(task.created_at).getTime() < freezeTs;
      });
    }

    // Apply quick filter-specific filtering
    if (activeQuickFilter) {
      const now = new Date();
      const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);

      switch (activeQuickFilter) {
        case 'recommended':
          // For taskers, use recommended tasks; otherwise show all sorted by recommendation
          if (profile?.role === 'tasker' && recommendedTasks) {
            result = (recommendedTasks as any[]).filter(task => {
              if (user?.id) {
                if (task.client_id === user.id) return false;
                if (task.accepted_bid?.tasker_id === user.id) return false;
              }
              return true;
            });

            // Keep recommended list frozen too
            if (freezeCreatedAt) {
              const freezeTs = new Date(freezeCreatedAt).getTime();
              result = result.filter(task => {
                if (!task.created_at) return true;
                return new Date(task.created_at).getTime() < freezeTs;
              });
            }
          }
          break;
        case 'nearYou':
          // Filter to tasks with location that match user's area
          if (profile?.location) {
            const userCity = profile.location.split(',')[0].trim().toLowerCase();
            result = result.filter(task => {
              if (!task.location) return false;
              const taskCity = task.location.split(',')[0].trim().toLowerCase();
              return taskCity.includes(userCity) || userCity.includes(taskCity);
            });
          }
          break;
        case 'new':
          // Filter to tasks created in last 2 days
          result = result.filter(task => new Date(task.created_at) > twoDaysAgo);
          break;
        case 'trending':
          // Filter to tasks with bids
          result = result.filter(task => (task.bid_count || 0) > 0);
          break;
        case 'urgent':
          // Filter to urgent tasks only
          result = result.filter(task => task.is_urgent);
          break;
        case 'remote':
          // Filter to remote tasks only
          result = result.filter(task => task.location_type === 'remote');
          break;
        case 'invited':
          // Filter to tasks where user is preferred tasker
          if (user?.id) {
            result = result.filter(task => task.preferred_tasker_id === user.id);
          }
          break;
      }
    }

    // Apply distance filter if coordinates are set
    if (filterCoords && filterDistance) {
      result = result.filter(task => {
        // If task has no coordinates, include it (fallback to text-based location)
        if (!task.latitude || !task.longitude) return true;

        const distance = calculateDistance(
          filterCoords.lat,
          filterCoords.lng,
          task.latitude,
          task.longitude
        );

        // For 100km+, include all tasks (no upper limit)
        if (filterDistance >= 100) return true;

        return distance <= filterDistance;
      });
    }

    return result;
  }, [activeQuickFilter, profile?.role, profile?.location, recommendedTasks, filteredTasks, user?.id, filterCoords, filterDistance, freezeCreatedAt]);

  // Calculate quick filter counts to conditionally show chips
  const quickFilterCounts = useMemo(() => {
    // Get base tasks (filtered out user's own tasks)
    let baseTasks = tasks;
    if (user?.id) {
      baseTasks = tasks.filter(task => {
        if (task.client_id === user.id) return false;
        if ((task as any).accepted_bid?.tasker_id === user.id) return false;
        return true;
      });
    }
    
    const now = new Date();
    const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);
    
    // Calculate nearYou count properly - match by city
    let nearYouCount = 0;
    if (profile?.location) {
      const userCity = profile.location.split(',')[0].trim().toLowerCase();
      nearYouCount = baseTasks.filter(task => {
        if (!task.location) return false;
        const taskCity = task.location.split(',')[0].trim().toLowerCase();
        return taskCity.includes(userCity) || userCity.includes(taskCity);
      }).length;
    }
    
    // Recommended only for taskers with actual recommended tasks
    const recommendedCount = profile?.role === 'tasker' && recommendedTasks 
      ? recommendedTasks.filter(task => {
          if (user?.id) {
            if ((task as any).client_id === user.id) return false;
            if ((task as any).accepted_bid?.tasker_id === user.id) return false;
          }
          return true;
        }).length 
      : 0;
    
    return {
      recommended: recommendedCount,
      nearYou: nearYouCount,
      trending: baseTasks.filter(t => ((t as any).bid_count || 0) > 0).length,
      new: baseTasks.filter(t => new Date(t.created_at) > twoDaysAgo).length,
      urgent: baseTasks.filter(t => t.is_urgent).length,
      remote: baseTasks.filter(t => t.location_type === 'remote').length,
      invited: user?.id ? baseTasks.filter(t => t.preferred_tasker_id === user.id).length : 0,
    };
  }, [tasks, user?.id, profile?.role, profile?.location, recommendedTasks]);

  // Get visible tasks with simple slicing (no virtual scrolling)
  const visibleTasks = useMemo(() => {
    return displayedTasks.slice(0, displayCount).map((item, index) => ({
      item,
      index,
      style: {},
    }));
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
      clearAllFilters();
      return;
    }
    clearAllFilters();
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
              className="pl-10 pr-10 py-2 bg-card border-border rounded-full"
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-muted-foreground" />
            {filters.searchQuery && (
              <button 
                onClick={() => {
                  updateFilter('searchQuery', '');
                  searchInputRef.current?.focus();
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2"
              >
                <X className="w-[18px] h-[18px] text-muted-foreground" />
              </button>
            )}
          </div>
          
          <Drawer>
            <DrawerTrigger asChild>
              <Button variant="outline" size="icon" className="rounded-xl">
                <SlidersHorizontal className="w-[18px] h-[18px]" />
              </Button>
            </DrawerTrigger>
            <DrawerContent className="max-h-[92vh]">
              <DrawerHeader className="pb-2">
                <DrawerTitle className="text-center">Filter Tasks</DrawerTitle>
              </DrawerHeader>
              
              <div className="px-4 pb-4 space-y-5 overflow-y-auto">
                {/* Category Filter */}
                <div>
                  <Label className="mb-2 block text-sm font-medium">Category</Label>
                  <CategoryMultiSelect 
                    categories={categories} 
                    selectedCategories={selectedCategories} 
                    onApply={cats => {
                      setSelectedCategories(cats);
                      if (cats.length > 0) {
                        updateFilter('categorySlug', cats[0]);
                      } else {
                        updateFilter('categorySlug', '');
                      }
                    }} 
                  />
                </div>

                {/* To Be Done Filter */}
                <div>
                  <Label className="mb-2 block text-sm font-medium text-muted-foreground uppercase text-xs tracking-wide">To be done</Label>
                  <div className="flex gap-2">
                    <Button
                      variant={filters.locationType === 'in-person' ? 'default' : 'outline'}
                      size="sm"
                      className="flex-1 rounded-xl"
                      onClick={() => updateFilter('locationType', filters.locationType === 'in-person' ? '' : 'in-person')}
                    >
                      In-person
                    </Button>
                    <Button
                      variant={filters.locationType === 'remote' ? 'default' : 'outline'}
                      size="sm"
                      className="flex-1 rounded-xl"
                      onClick={() => updateFilter('locationType', filters.locationType === 'remote' ? '' : 'remote')}
                    >
                      Remotely
                    </Button>
                    <Button
                      variant={!filters.locationType ? 'default' : 'outline'}
                      size="sm"
                      className="flex-1 rounded-xl"
                      onClick={() => updateFilter('locationType', '')}
                    >
                      All
                    </Button>
                  </div>
                </div>

                {/* Suburb Filter */}
                <div>
                  <Label className="mb-2 block text-sm font-medium">Suburb</Label>
                  <LocationAutocomplete
                    value={filterSuburb}
                    onChange={setFilterSuburb}
                    onSelect={(selection) => {
                      setFilterSuburb(selection.display_name);
                      setFilterCoords({ lat: selection.lat, lng: selection.lng });
                      updateFilter('location', selection.display_name);
                    }}
                    placeholder="Search suburb or city..."
                    className="bg-background"
                  />
                </div>

                {/* Distance Filter */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <Label className="text-sm font-medium">Distance</Label>
                    <span className="text-xs text-muted-foreground">
                      {filterDistance >= 100 ? '100km+' : `${filterDistance}km`}
                    </span>
                  </div>
                  <Slider 
                    min={0} 
                    max={5} 
                    step={1} 
                    value={[distanceOptions.indexOf(filterDistance)]} 
                    onValueChange={([index]) => {
                      setFilterDistance(distanceOptions[index]);
                    }} 
                  />
                  <div className="flex justify-between mt-1 px-0.5">
                    {distanceOptions.map((km) => (
                      <span key={km} className="text-[10px] text-muted-foreground">
                        {km >= 100 ? '100+' : km}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Budget Range */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <Label className="text-sm font-medium">Budget Range</Label>
                    <span className="text-xs text-muted-foreground">
                      {filters.minBudget === 0 && filters.maxBudget === 100000 
                        ? 'Any' 
                        : `R${filters.minBudget.toLocaleString()} - R${filters.maxBudget.toLocaleString()}`}
                    </span>
                  </div>
                  <Slider 
                    min={0} 
                    max={100000} 
                    step={1000} 
                    value={[filters.minBudget, filters.maxBudget]} 
                    onValueChange={([min, max]) => {
                      updateFilter('minBudget', min);
                      updateFilter('maxBudget', max);
                    }} 
                  />
                </div>

                {/* Task Availability Toggles */}
                <div className="space-y-3">
                  <Label className="text-sm font-medium">Task Availability</Label>
                  
                  <div className="flex items-center justify-between py-2 border-b border-border">
                    <div>
                      <span className="text-sm">Available tasks only</span>
                      <p className="text-xs text-muted-foreground">Show only open tasks</p>
                    </div>
                    <Switch 
                      checked={filters.availableTasksOnly} 
                      onCheckedChange={checked => updateFilter('availableTasksOnly', checked)} 
                    />
                  </div>

                  <div className="flex items-center justify-between py-2">
                    <div>
                      <span className="text-sm">Tasks with no offers only</span>
                      <p className="text-xs text-muted-foreground">Show only fresh tasks</p>
                    </div>
                    <Switch 
                      checked={filters.isUrgent || false} 
                      onCheckedChange={checked => updateFilter('isUrgent', checked)} 
                    />
                  </div>
                </div>

                {/* Sort Options */}
                <div>
                  <Label className="mb-2 block text-sm font-medium">Sort By</Label>
                  <RadioGroup 
                    value={filters.sortBy} 
                    onValueChange={(value: any) => updateFilter('sortBy', value)}
                    className="space-y-2"
                  >
                    <Label 
                      htmlFor="sort-recommended" 
                      className={cn(
                        "flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors",
                        filters.sortBy === 'recommended' ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50"
                      )}
                    >
                      <RadioGroupItem value="recommended" id="sort-recommended" className="sr-only" />
                      <Star className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">Recommended</span>
                    </Label>
                    
                    <Label 
                      htmlFor="sort-newest" 
                      className={cn(
                        "flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors",
                        filters.sortBy === 'newest' ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50"
                      )}
                    >
                      <RadioGroupItem value="newest" id="sort-newest" className="sr-only" />
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">Most recently posted</span>
                    </Label>
                    
                    <Label 
                      htmlFor="sort-due-soon" 
                      className={cn(
                        "flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors",
                        filters.sortBy === 'due_soon' ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50"
                      )}
                    >
                      <RadioGroupItem value="due_soon" id="sort-due-soon" className="sr-only" />
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">Due soon</span>
                    </Label>
                    
                    <Label 
                      htmlFor="sort-closest" 
                      className={cn(
                        "flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors",
                        filters.sortBy === 'closest' ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50"
                      )}
                    >
                      <RadioGroupItem value="closest" id="sort-closest" className="sr-only" />
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">Closest to me</span>
                    </Label>
                    
                    <Label 
                      htmlFor="sort-budget-low" 
                      className={cn(
                        "flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors",
                        filters.sortBy === 'budget_low' ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50"
                      )}
                    >
                      <RadioGroupItem value="budget_low" id="sort-budget-low" className="sr-only" />
                      <DollarSign className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">Lowest price</span>
                    </Label>
                    
                    <Label 
                      htmlFor="sort-budget-high" 
                      className={cn(
                        "flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors",
                        filters.sortBy === 'budget_high' ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50"
                      )}
                    >
                      <RadioGroupItem value="budget_high" id="sort-budget-high" className="sr-only" />
                      <DollarSign className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">Highest price</span>
                    </Label>
                  </RadioGroup>
                </div>
              </div>

              <DrawerFooter className="pt-2 border-t border-border">
                {totalActiveFiltersCount > 0 ? (
                  <Button variant="outline" onClick={clearAllFilters} className="w-full">
                    Clear All ({totalActiveFiltersCount})
                  </Button>
                ) : (
                  <p className="text-xs text-center text-muted-foreground py-2">
                    Swipe down to close
                  </p>
                )}
              </DrawerFooter>
            </DrawerContent>
          </Drawer>
        </div>
      </div>

      {/* Quick Filter Badges - Hide when in search mode with no query */}
      {!(isSearchMode && !filters.searchQuery) && (
        <div className="border-b border-border">
          <div className="max-w-[375px] md:max-w-3xl lg:max-w-none lg:px-8 mx-auto px-[9px] py-3">
            <ScrollArea className="w-full whitespace-nowrap">
            <div className="flex gap-2">
              {quickFilterCounts.recommended > 0 && (
                <Badge variant={isQuickFilterActive('recommended') ? 'default' : 'outline'} className="cursor-pointer rounded-full px-3 py-1.5 text-xs hover:bg-primary/10 transition-colors" onClick={() => handleQuickFilter('recommended')}>
                  <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                  Recommended
                </Badge>
              )}
              {quickFilterCounts.nearYou > 0 && (
                <Badge variant={isQuickFilterActive('nearYou') ? 'default' : 'outline'} className="cursor-pointer rounded-full px-3 py-1.5 text-xs hover:bg-primary/10 transition-colors" onClick={() => handleQuickFilter('nearYou')}>
                  <MapPin className="w-3.5 h-3.5 mr-1.5" />
                  Near You
                </Badge>
              )}
              {quickFilterCounts.trending > 0 && (
                <Badge variant={isQuickFilterActive('trending') ? 'default' : 'outline'} className="cursor-pointer rounded-full px-3 py-1.5 text-xs hover:bg-primary/10 transition-colors" onClick={() => handleQuickFilter('trending')}>
                  <TrendingUp className="w-3.5 h-3.5 mr-1.5" />
                  Trending
                </Badge>
              )}
              {quickFilterCounts.new > 0 && (
                <Badge variant={isQuickFilterActive('new') ? 'default' : 'outline'} className="cursor-pointer rounded-full px-3 py-1.5 text-xs hover:bg-primary/10 transition-colors" onClick={() => handleQuickFilter('new')}>
                  <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                  New
                </Badge>
              )}
              {quickFilterCounts.urgent > 0 && (
                <Badge variant={isQuickFilterActive('urgent') ? 'default' : 'outline'} className="cursor-pointer rounded-full px-3 py-1.5 text-xs hover:bg-primary/10 transition-colors" onClick={() => handleQuickFilter('urgent')}>
                  <Clock className="w-3.5 h-3.5 mr-1.5" />
                  Urgent
                </Badge>
              )}
              {quickFilterCounts.remote > 0 && (
                <Badge variant={isQuickFilterActive('remote') ? 'default' : 'outline'} className="cursor-pointer rounded-full px-3 py-1.5 text-xs hover:bg-primary/10 transition-colors" onClick={() => handleQuickFilter('remote')}>
                  <Wifi className="w-3.5 h-3.5 mr-1.5" />
                  Remote
                </Badge>
              )}
              {quickFilterCounts.invited > 0 && (
                <Badge variant={isQuickFilterActive('invited') ? 'default' : 'outline'} className="cursor-pointer rounded-full px-3 py-1.5 text-xs hover:bg-primary/10 transition-colors" onClick={() => handleQuickFilter('invited')}>
                  <Mail className="w-3.5 h-3.5 mr-1.5" />
                  Invited
                </Badge>
              )}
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
              {totalActiveFiltersCount > 0 && <Button variant="outline" onClick={clearAllFilters}>
                  Clear All Filters
                </Button>}
              {profile?.role === 'client' && <Button onClick={() => navigate('/post-task')} className="mt-4">
                  <Plus className="w-4 h-4 mr-2" />
                  Post a Task
                </Button>}
            </div> : <>
            {/* Task List */}
            <div 
              className="px-[9px] space-y-2 lg:space-y-0 lg:grid lg:grid-cols-3 xl:grid-cols-4 lg:gap-4"
            >
              {visibleTasks.map(({ item: task, index }) => {
                const taskCategory = categories.find(cat => cat.slug === task.category_slug);
                const CategoryIcon = taskCategory ? getCategoryIcon(taskCategory.icon) : undefined;
                const isNew = new Date().getTime() - new Date(task.created_at).getTime() < 48 * 60 * 60 * 1000;
                const bidCount = (task as any).bid_count ?? (Array.isArray((task as any).bids) ? (task as any).bids.length : 0);
                const isInvited = task.preferred_tasker_id === user?.id;
                const hasUserBid = userBidTaskIdSet.has(task.id);
                return (
                  <div 
                    key={task.id} 
                    onClick={() => navigate(`/tasks/${task.id}`)}
                  >
                    <TaskCard 
                      taskId={task.id} 
                      title={task.title} 
                      description={task.description} 
                      budgetData={{ 
                        budget: task.budget, 
                        budget_type: task.budget_type, 
                        min_budget: task.min_budget, 
                        max_budget: task.max_budget, 
                        hourly_rate: task.hourly_rate, 
                        estimated_hours: task.estimated_hours 
                      }} 
                      acceptedBidAmount={(task as any).accepted_bid?.amount ?? null} 
                      distance={task.location || undefined} 
                      category={(task as any).service_subcategories?.name || task.category || 'General'} 
                      categorySlug={task.category_slug} 
                      categoryIcon={CategoryIcon} 
                      urgency={task.is_urgent ? 'urgent' : 'normal'} 
                      status={task.status.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())} 
                      postedAt={new Date(task.created_at)} 
                      image={task.attachments?.[0]} 
                      isNew={isNew} 
                      bidCount={bidCount} 
                      isInvited={isInvited} 
                      hasUserBid={hasUserBid}
                      neededBy={task.specific_date} 
                    />
                  </div>
                );
              })}
            </div>
            
            {/* Load more trigger */}
            <div ref={loadMoreRef} className="py-6 text-center">
              {hasMore ? (
                <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto" />
              ) : visibleTasks.length > 0 && (
                <p className="text-sm text-muted-foreground">No more tasks</p>
              )}
            </div>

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

      {/* Floating Action Button - Only for clients */}
      {profile?.role !== 'tasker' && (
        <button 
          onClick={() => navigate('/post-task-options')} 
          className={cn(
            "fixed right-4 bottom-[88px] w-12 h-12 rounded-full gradient-primary border border-border flex items-center justify-center shadow-lg active:scale-95 transition-all duration-300 z-40 lg:hidden",
            isFabVisible ? "translate-y-0 opacity-100" : "translate-y-20 opacity-0"
          )}
        >
          <Plus className="w-5 h-5 text-primary-foreground" />
        </button>
      )}
    </div>
  </>;
}