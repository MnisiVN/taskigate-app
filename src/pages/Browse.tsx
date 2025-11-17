import { useState, useMemo, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { TaskCard } from "@/components/TaskCard";
import { TaskDetails } from "@/components/TaskDetails";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LocationFilterPopover } from "@/components/browse/LocationFilterPopover";
import { SubcategoryMultiSelect } from "@/components/browse/SubcategoryMultiSelect";
import { FilterDrawer } from "@/components/browse/FilterDrawer";
import { HeroCarousel } from "@/components/browse/HeroCarousel";
import { CategoryScroll } from "@/components/browse/CategoryScroll";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, MapPin, SlidersHorizontal, ArrowLeft, Star, Clock, Calendar, Target, DollarSign, Check } from "lucide-react";
import { TaskCardSkeleton } from "@/components/dashboard/TaskCardSkeleton";
import { BrowseFilterSkeleton, BrowseContentSkeleton } from "@/components/browse/BrowsePageSkeleton";
import { Skeleton } from "@/components/ui/skeleton";
import { TasksMap } from "@/components/TasksMap";
import { useServiceCategories, useServiceSubcategories } from "@/hooks/useServiceCategories";
import { useIsMobile } from "@/hooks/use-mobile";
import { useTasks } from "@/hooks/useTasks";
import { formatDistanceToNow, differenceInHours } from "date-fns";
import { formatTaskBudget } from "@/lib/utils";
import { geocodeLocation, haversineKm } from "@/lib/geocode";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

type LocationFilter = {
  suburb: string;
  locationType: "in-person" | "remote" | "all";
  distance: number;
  center?: { lat: number; lng: number } | null;
};

const Browse = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  
  // Load location preferences from localStorage
  const [locationFilter, setLocationFilter] = useState<LocationFilter>(() => {
    const saved = localStorage.getItem("taskigate_location_filter");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const locType = parsed.locationType || "all";
        return { 
          suburb: parsed.suburb || "johannesburg", 
          locationType: (locType === "in-person" || locType === "remote" || locType === "all") ? locType : "all",
          distance: parsed.distance ?? 50, 
          center: parsed.center ?? null 
        };
      } catch (e) {
        return { suburb: "johannesburg", locationType: "all", distance: 50, center: null };
      }
    }
    return { suburb: "johannesburg", locationType: "all", distance: 50, center: null };
  });
  
  const [otherFilters, setOtherFilters] = useState<{
    availableOnly: boolean;
    noOffersOnly: boolean;
  }>(() => {
    const saved = localStorage.getItem('taskigate_other_filters');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return { availableOnly: false, noOffersOnly: false };
      }
    }
    return { availableOnly: false, noOffersOnly: false };
  });
  
  const [priceFilter, setPriceFilter] = useState("any");
  const [sortBy, setSortBy] = useState("recommended");
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  
  // Save location filter to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem("taskigate_location_filter", JSON.stringify(locationFilter));
  }, [locationFilter]);
  
  // Save other filters to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('taskigate_other_filters', JSON.stringify(otherFilters));
  }, [otherFilters]);
  
  const { categories } = useServiceCategories();
  const { data: allSubcategories } = useServiceSubcategories();
  const { data: tasks, isLoading: tasksLoading } = useTasks({
    category: "all",
    status: "all", // Fetch all task statuses, we'll filter client-side
    search: searchQuery,
  });
  const isMobile = useIsMobile();
  const { user } = useAuth();
  const [userLocation, setUserLocation] = useState<string | null>(null);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [taskDistances, setTaskDistances] = useState<Map<string, number>>(new Map());
  const [userBidTaskIds, setUserBidTaskIds] = useState<Set<string>>(new Set());
  
  // Fetch user's profile location and existing bids
  useEffect(() => {
    if (!user?.id) return;
    
    const fetchUserData = async () => {
      // Fetch profile location
      const { data: profile } = await supabase
        .from('profiles')
        .select('location')
        .eq('user_id', user.id)
        .single();
      
      if (profile?.location) {
        setUserLocation(profile.location);
        // Geocode the user's location
        const coords = await geocodeLocation(profile.location);
        setUserCoords(coords);
      }
      
      // Fetch user's existing bids
      const { data: bids } = await supabase
        .from('bids')
        .select('task_id')
        .eq('tasker_id', user.id);
      
      if (bids) {
        setUserBidTaskIds(new Set(bids.map(bid => bid.task_id)));
      }
    };
    
    fetchUserData();
  }, [user?.id]);
  
  // Calculate distances when sorting by closest
  useEffect(() => {
    if (sortBy !== 'closest' || !userCoords || !tasks) return;
    
    const calculateDistances = async () => {
      const distances = new Map<string, number>();
      
      for (const task of tasks) {
        if (!task.location || task.location_type === 'remote') {
          distances.set(task.id, Infinity);
          continue;
        }
        
        const taskCoords = await geocodeLocation(task.location);
        if (!taskCoords) {
          distances.set(task.id, Infinity);
          continue;
        }
        
        const distance = haversineKm(userCoords, taskCoords);
        distances.set(task.id, distance);
      }
      
      setTaskDistances(distances);
    };
    
    calculateDistances();
  }, [sortBy, userCoords, tasks]);
  
  // Filter and sort tasks
  const filteredTasks = useMemo(() => {
    if (!tasks) return [];
    
    let filtered = [...tasks];
    
    // Filter out user's own tasks
    if (user?.id) {
      filtered = filtered.filter(task => task.client_id !== user.id);
    }
    
    // Category filter (multi-select) - selected values are subcategory slugs
    // Tasks store subcategory slugs in the `category` field (NOT `category_slug`)
    if (selectedCategories.length > 0) {
      filtered = filtered.filter(task => {
        if (!task.category) return false;
        return selectedCategories.includes(task.category);
      });
    }
    
    // Apply other filters
    if (otherFilters.availableOnly) {
      filtered = filtered.filter(task => 
        !task.accepted_bid_id && !userBidTaskIds.has(task.id)
      );
    }
    
    if (otherFilters.noOffersOnly) {
      filtered = filtered.filter(task => (task.bid_count || 0) === 0);
    }
    
    // Price filter
    if (priceFilter !== "any") {
      if (priceFilter.includes("+")) {
        // Handle "5000+" case
        const min = Number(priceFilter.replace("+", ""));
        filtered = filtered.filter(task => {
          const budget = Number(task.budget);
          return budget >= min;
        });
      } else {
        // Handle "min-max" case
        const [min, max] = priceFilter.split("-").map(v => Number(v));
        filtered = filtered.filter(task => {
          const budget = Number(task.budget);
          return budget >= min && budget <= max;
        });
      }
    }
    
    // Location filter
    if (locationFilter.locationType === "remote") {
      // Show only remote tasks
      filtered = filtered.filter(task => 
        task.location_type === "remote" || 
        !task.location || 
        task.location.toLowerCase().includes("remote")
      );
    } else if (locationFilter.locationType === "in-person") {
      // Show only in-person tasks
      filtered = filtered.filter(task => 
        task.location && 
        task.location_type !== "remote" &&
        !task.location.toLowerCase().includes("remote")
      );
      
      // If suburb specified, filter by location match
      if (locationFilter.suburb && locationFilter.suburb.trim()) {
        const suburbLower = locationFilter.suburb.toLowerCase().trim();
        const distance = locationFilter.distance || 50;
        
        filtered = filtered.filter(task => {
          if (!task.location) return false;
          
          const taskLocationLower = task.location.toLowerCase();
          
          // Extract main search terms from suburb (e.g., "polokwane" from "Polokwane, Limpopo")
          const searchTerms = suburbLower.split(',').map(p => p.trim()).filter(p => p);
          const mainTerm = searchTerms[0]; // Primary location (e.g., "polokwane")
          
          // Split task location into parts
          const taskLocationParts = taskLocationLower.split(',').map(p => p.trim()).filter(p => p);
          const taskMainTerm = taskLocationParts[0]; // Primary location of task
          
          // Extract provinces from both locations
          const provinces = ['gauteng', 'western cape', 'eastern cape', 'kwazulu-natal', 
                           'limpopo', 'mpumalanga', 'north west', 'northern cape', 'free state'];
          const searchProvince = provinces.find(p => suburbLower.includes(p));
          const taskProvince = provinces.find(p => taskLocationLower.includes(p));
          
          // For distances < 25km: Strict matching on main location term only (exclude province)
          if (distance < 25) {
            // Must match the primary city/suburb, not the province
            return taskMainTerm.includes(mainTerm) || mainTerm.includes(taskMainTerm);
          }
          
          // For 25-50km: Check main term and allow some word overlap (exclude province matching)
          if (distance < 50) {
            // Direct match on main term
            if (taskMainTerm.includes(mainTerm) || mainTerm.includes(taskMainTerm)) {
              return true;
            }
            
            // Allow word overlap in main terms only (not provinces)
            const suburbWords = mainTerm.split(/\s+/);
            const taskWords = taskMainTerm.split(/\s+/);
            
            const hasWordOverlap = suburbWords.some(suburbWord => 
              suburbWord.length >= 3 && taskWords.some(taskWord => 
                taskWord.includes(suburbWord) || suburbWord.includes(taskWord)
              )
            );
            
            return hasWordOverlap;
          }
          
          // For 50-100km: Match main city OR same province (more lenient)
          if (distance < 100) {
            // Direct city match
            if (taskMainTerm.includes(mainTerm) || mainTerm.includes(taskMainTerm)) {
              return true;
            }
            
            // Same province match for distances >= 50km
            if (searchProvince && taskProvince && searchProvince === taskProvince) {
              return true;
            }
            
            return false;
          }
          
          // For 100km+: Show all tasks
          return true;
        });
      }
    }
    // "all" shows everything
    
    // Sort
    switch (sortBy) {
      case "lowest-price":
        filtered.sort((a, b) => Number(a.budget) - Number(b.budget));
        break;
      case "highest-price":
        filtered.sort((a, b) => Number(b.budget) - Number(a.budget));
        break;
      case "due-soon":
        // Sort by created_at (older tasks first = more urgent)
        filtered.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
        break;
      case "closest":
        // Sort by distance from user's profile location
        if (userCoords && taskDistances.size > 0) {
          filtered.sort((a, b) => {
            const distanceA = taskDistances.get(a.id) ?? Infinity;
            const distanceB = taskDistances.get(b.id) ?? Infinity;
            return distanceA - distanceB;
          });
        }
        break;
      case "recommended":
        // Sort by combination: fewer bids (more opportunity) + recent
        filtered.sort((a, b) => {
          const now = Date.now();
          const aRecency = now - new Date(a.created_at).getTime();
          const bRecency = now - new Date(b.created_at).getTime();
          const aBids = a.bid_count || 0;
          const bBids = b.bid_count || 0;
          
          // Score: prioritize tasks with fewer bids and more recent
          const aScore = (5 - Math.min(aBids, 5)) * 1000 - (aRecency / 3600000); // Convert to hours
          const bScore = (5 - Math.min(bBids, 5)) * 1000 - (bRecency / 3600000);
          
          return bScore - aScore;
        });
        break;
      case "recent":
      default:
        // Sort by created_at desc (most recent first)
        filtered.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        break;
    }
    
    return filtered;
  }, [tasks, selectedCategories, priceFilter, locationFilter, sortBy, otherFilters, user?.id]);
  
  const selectedTask = filteredTasks.find(task => task.id === selectedTaskId);

  const handleTaskClick = useCallback((taskId: string) => {
    if (isMobile) {
      navigate(`/tasks/${taskId}`);
    } else {
      setSelectedTaskId(taskId);
    }
  }, [isMobile, navigate]);


  // Show comprehensive loading skeleton
  if (tasksLoading) {
    return (
      <div className="min-h-screen bg-background pb-20 md:pb-4">
        {/* Filter Bar Skeleton */}
        <BrowseFilterSkeleton />
        
        {/* Content Skeleton */}
        <BrowseContentSkeleton />
      </div>
    );
  }

  // Handle category toggle from CategoryScroll
  const handleCategoryToggle = (categorySlug: string) => {
    setSelectedCategories(prev => 
      prev.includes(categorySlug) 
        ? prev.filter(c => c !== categorySlug)
        : [...prev, categorySlug]
    );
  };

  // Separate tasks into sections
  const urgentTasks = useMemo(() => 
    filteredTasks.filter(task => {
      const hoursOld = differenceInHours(new Date(), new Date(task.created_at));
      return hoursOld < 24 && (task.bid_count || 0) < 3;
    }).slice(0, 6),
    [filteredTasks]
  );

  const newTasks = useMemo(() => 
    filteredTasks.filter(task => {
      const hoursOld = differenceInHours(new Date(), new Date(task.created_at));
      return hoursOld < 12;
    }).slice(0, 6),
    [filteredTasks]
  );

  const remoteTasks = useMemo(() => 
    filteredTasks.filter(task => task.location_type === 'remote').slice(0, 6),
    [filteredTasks]
  );

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-4">
      {/* Sticky Search Bar */}
      <div className="border-b border-border bg-background sticky top-16 z-50 shadow-sm">
        <div className="w-full px-4 py-2.5">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search tasks..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-9 rounded-full border-muted"
              />
            </div>

            {/* Filter Button */}
            <FilterDrawer
              selectedCategories={selectedCategories}
              setSelectedCategories={setSelectedCategories}
              locationFilter={locationFilter}
              setLocationFilter={setLocationFilter}
              otherFilters={otherFilters}
              setOtherFilters={setOtherFilters}
              priceFilter={priceFilter}
              setPriceFilter={setPriceFilter}
              sortBy={sortBy}
              setSortBy={setSortBy}
              subcategories={allSubcategories || []}
            />
          </div>
        </div>
      </div>

      {/* Hero Carousel */}
      <HeroCarousel />

      {/* Category Scroll */}
      <CategoryScroll 
        selectedCategories={selectedCategories}
        onCategoryClick={handleCategoryToggle}
        subcategories={allSubcategories || []}
      />

      {/* Flash Sale / Urgent Tasks Section */}
      {urgentTasks.length > 0 && (
        <div className="px-4 py-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold">⚡ Urgent Tasks</h2>
            <Button variant="ghost" size="sm" className="text-xs text-primary">
              See All
            </Button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
            {urgentTasks.map((task) => {
              const subcategory = allSubcategories?.find(sub => sub.slug === task.category);
              return (
                <TaskCard
                  key={task.id}
                  id={task.id}
                  title={task.title}
                  description={task.description}
                  budget={formatTaskBudget(task)}
                  location={task.location || "Remote"}
                  category={subcategory?.name || task.category || "General"}
                  timeAgo={formatDistanceToNow(new Date(task.created_at), { addSuffix: true })}
                  bids={task.bid_count || 0}
                  isRemote={!task.location}
                  status={task.status}
                  isUrgent={true}
                  onClick={() => handleTaskClick(task.id)}
                  photos={task.attachments?.slice(0, 3) || []}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* New Arrivals Section */}
      {newTasks.length > 0 && (
        <div className="px-4 py-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold">✨ New Arrivals</h2>
            <Button variant="ghost" size="sm" className="text-xs text-primary">
              See All
            </Button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
            {newTasks.map((task) => {
              const subcategory = allSubcategories?.find(sub => sub.slug === task.category);
              return (
                <TaskCard
                  key={task.id}
                  id={task.id}
                  title={task.title}
                  description={task.description}
                  budget={formatTaskBudget(task)}
                  location={task.location || "Remote"}
                  category={subcategory?.name || task.category || "General"}
                  timeAgo={formatDistanceToNow(new Date(task.created_at), { addSuffix: true })}
                  bids={task.bid_count || 0}
                  isRemote={!task.location}
                  status={task.status}
                  isNew={true}
                  onClick={() => handleTaskClick(task.id)}
                  photos={task.attachments?.slice(0, 3) || []}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* Remote Tasks Section */}
      {remoteTasks.length > 0 && (
        <div className="px-4 py-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold">💻 Work Remotely</h2>
            <Button variant="ghost" size="sm" className="text-xs text-primary">
              See All
            </Button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
            {remoteTasks.map((task) => {
              const subcategory = allSubcategories?.find(sub => sub.slug === task.category);
              return (
                <TaskCard
                  key={task.id}
                  id={task.id}
                  title={task.title}
                  description={task.description}
                  budget={formatTaskBudget(task)}
                  location={task.location || "Remote"}
                  category={subcategory?.name || task.category || "General"}
                  timeAgo={formatDistanceToNow(new Date(task.created_at), { addSuffix: true })}
                  bids={task.bid_count || 0}
                  isRemote={true}
                  status={task.status}
                  onClick={() => handleTaskClick(task.id)}
                  photos={task.attachments?.slice(0, 3) || []}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* Main Tasks Grid - All Results */}
      <div className="px-4 py-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold">All Tasks</h2>
          <span className="text-xs text-muted-foreground">{filteredTasks.length} results</span>
        </div>
        
        {filteredTasks.length === 0 ? (
          <div className="text-center py-12 bg-card rounded-lg border border-border">
            <Search className="h-12 w-12 mx-auto mb-4 text-muted-foreground/40" />
            <p className="text-lg font-semibold mb-2">No tasks found</p>
            <p className="text-sm text-muted-foreground mb-4">
              Try adjusting your filters or search query
            </p>
            <Button variant="outline" onClick={() => {
              setSearchQuery("");
              setSelectedCategories([]);
              setPriceFilter("any");
              setLocationFilter({ suburb: "", locationType: "all", distance: 50, center: null });
              setOtherFilters({ availableOnly: false, noOffersOnly: false });
            }}>
              Clear All Filters
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
            {filteredTasks.map((task) => {
              const hoursAgo = differenceInHours(new Date(), new Date(task.created_at));
              const isNew = hoursAgo < 24 && task.status === 'open';
              const subcategory = allSubcategories?.find(sub => sub.slug === task.category);
              const acceptedBid = task.accepted_bid_id 
                ? task.bids?.find(bid => bid.id === task.accepted_bid_id)
                : null;
              
              return (
                <TaskCard
                  key={task.id}
                  id={task.id}
                  title={task.title}
                  description={task.description}
                  budget={formatTaskBudget(task)}
                  location={task.location || "Remote"}
                  category={subcategory?.name || task.category || "General"}
                  acceptedBidAmount={acceptedBid?.amount || null}
                  timeAgo={formatDistanceToNow(new Date(task.created_at), { addSuffix: true })}
                  bids={task.bid_count || 0}
                  isRemote={!task.location}
                  status={task.status}
                  isNew={isNew}
                  isUrgent={task.is_urgent || false}
                  postedBy={{
                    name: `${task.profiles?.first_name || ''} ${task.profiles?.last_name || 'Anonymous'}`.trim(),
                    avatar: task.profiles?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${task.client_id}`,
                   }}
                   onClick={() => handleTaskClick(task.id)}
                   photos={task.attachments?.slice(0, 3) || []}
                 />
               );
             })}
           </div>
         )}
      </div>
    </div>
  );
};

export default Browse;
