import { useServiceCategories } from "@/hooks/useServiceCategories";
import { useOpenTasks } from "@/hooks/useTasks";
import { useTaskSearch } from "@/hooks/useTaskSearch";
import { useAuth } from "@/contexts/AuthContext";
import { TaskCard } from "@/components/TaskCard";
import { getCategoryIcon } from "@/lib/iconMapping";
import { BottomNav } from "@/components/BottomNav";
import { CategoryMultiSelect } from "@/components/browse/CategoryMultiSelect";
import { SubcategoryMultiSelect } from "@/components/browse/SubcategoryMultiSelect";

import { CategorySkeleton, TaskListSkeleton } from "@/components/discover/DiscoverSkeleton";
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
import { Search, Mic, SlidersHorizontal, TrendingUp, Sparkles, Clock, Wifi, Plus, Calendar, MapPin, ArrowDown, ArrowUp } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useMemo, useState } from "react";

export default function Discover() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { categories, loading: categoriesLoading } = useServiceCategories();
  const { tasks, loading: tasksLoading } = useOpenTasks();
  const { filters, filteredTasks, updateFilter, clearFilters, activeFiltersCount } = useTaskSearch(tasks);

  // Track selected categories and subcategories for multi-select
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedSubcategories, setSelectedSubcategories] = useState<string[]>([]);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 20;
  
  // Calculate pagination
  const totalPages = Math.ceil(filteredTasks.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const paginatedTasks = filteredTasks.slice(startIndex, endIndex);
  
  // Reset to page 1 when filters change
  useMemo(() => {
    setCurrentPage(1);
  }, [filteredTasks.length]);

  // Group tasks by sections
  const { trendingTasks, newTasks, nearbyTasks } = useMemo(() => {
    const trending = tasks
      .filter(task => (task.bid_count || 0) >= 2)
      .slice(0, 5);
    
    const recent = tasks
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 5);
    
    const nearby = tasks
      .filter(task => {
        if (!task.location || !profile?.location) return false;
        const taskLoc = task.location.toLowerCase();
        const profileLoc = profile.location.toLowerCase();
        return taskLoc.includes(profileLoc) || profileLoc.includes(taskLoc);
      })
      .slice(0, 5);
    
    return {
      trendingTasks: trending,
      newTasks: recent,
      nearbyTasks: nearby
    };
  }, [tasks, profile?.location]);

  const handleQuickFilter = (filterType: string) => {
    clearFilters();
    
    switch (filterType) {
      case 'trending':
        updateFilter('sortBy', 'popular');
        break;
      case 'new':
        updateFilter('sortBy', 'newest');
        break;
      case 'urgent':
        updateFilter('isUrgent', true);
        break;
      case 'remote':
        updateFilter('locationType', 'remote');
        break;
    }
  };

  const isQuickFilterActive = (filterType: string) => {
    switch (filterType) {
      case 'trending':
        return filters.sortBy === 'popular';
      case 'new':
        return filters.sortBy === 'newest';
      case 'urgent':
        return filters.isUrgent === true;
      case 'remote':
        return filters.locationType === 'remote';
      default:
        return false;
    }
  };

  return (
    <div className="min-h-screen pb-20 relative bg-background max-w-[375px] md:max-w-3xl mx-auto">
      {/* Header with Search & Filters */}
      <div className="bg-primary-solid px-3 md:px-6 py-3 flex flex-col gap-2.5 border-b border-border sticky top-0 z-20">
        <div className="flex items-center gap-2">
          <div className="flex-1 relative">
            <Input
              type="search"
              placeholder="Search tasks, services, locations..."
              value={filters.searchQuery}
              onChange={(e) => updateFilter('searchQuery', e.target.value)}
              className="pl-10 pr-10 bg-card border-border rounded-2xl"
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-muted-foreground" />
            <Mic className="absolute right-3 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-muted-foreground" />
          </div>
          
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="relative rounded-lg">
                <SlidersHorizontal className="w-[18px] h-[18px]" />
                {activeFiltersCount > 0 && (
                  <Badge variant="destructive" className="absolute -top-1 -right-1 h-4 w-4 p-0 flex items-center justify-center text-[10px]">
                    {activeFiltersCount}
                  </Badge>
                )}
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
                  <CategoryMultiSelect
                    categories={categories}
                    selectedCategories={selectedCategories}
                    onApply={(cats) => {
                      setSelectedCategories(cats);
                      if (cats.length > 0) {
                        updateFilter('categorySlug', cats[0]);
                      } else {
                        updateFilter('categorySlug', '');
                      }
                    }}
                  />
                </div>

                {/* Location */}
                <div>
                  <Label className="mb-3 block text-sm font-semibold">Location</Label>
                  <Select 
                    value={filters.location || "all"} 
                    onValueChange={(value) => updateFilter('location', value === "all" ? "" : value)}
                  >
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
                    Price Range: {filters.minBudget === 0 && filters.maxBudget === 100000 
                      ? 'Any price' 
                      : `R${filters.minBudget} - R${filters.maxBudget}`}
                  </Label>
                  <Slider 
                    min={0} 
                    max={100000} 
                    step={1000} 
                    value={[filters.minBudget, filters.maxBudget]} 
                    onValueChange={([min, max]) => {
                      updateFilter('minBudget', min);
                      updateFilter('maxBudget', max);
                    }} 
                    className="mt-2"
                  />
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
                      <Switch
                        id="available-only"
                        checked={filters.availableTasksOnly}
                        onCheckedChange={(checked) => updateFilter('availableTasksOnly', checked)}
                      />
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
                      <Switch
                        id="no-bids"
                        checked={filters.tasksWithNoBids}
                        onCheckedChange={(checked) => updateFilter('tasksWithNoBids', checked)}
                      />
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
                {activeFiltersCount > 0 && (
                  <Button 
                    variant="outline" 
                    onClick={clearFilters} 
                    className="w-full"
                  >
                    Clear All Filters ({activeFiltersCount})
                  </Button>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      {/* Quick Filter Badges */}
      <div className="px-4 py-3 border-b border-border">
        <ScrollArea className="w-full whitespace-nowrap">
          <div className="flex gap-2">
            <Badge
              variant={isQuickFilterActive('trending') ? 'default' : 'outline'}
              className="cursor-pointer rounded-full px-3 py-1.5 text-xs hover:bg-primary/10 transition-colors"
              onClick={() => handleQuickFilter('trending')}
            >
              <TrendingUp className="w-3.5 h-3.5 mr-1.5" />
              Trending
            </Badge>
            <Badge
              variant={isQuickFilterActive('new') ? 'default' : 'outline'}
              className="cursor-pointer rounded-full px-3 py-1.5 text-xs hover:bg-primary/10 transition-colors"
              onClick={() => handleQuickFilter('new')}
            >
              <Sparkles className="w-3.5 h-3.5 mr-1.5" />
              New
            </Badge>
            <Badge
              variant={isQuickFilterActive('urgent') ? 'default' : 'outline'}
              className="cursor-pointer rounded-full px-3 py-1.5 text-xs hover:bg-primary/10 transition-colors"
              onClick={() => handleQuickFilter('urgent')}
            >
              <Clock className="w-3.5 h-3.5 mr-1.5" />
              Urgent
            </Badge>
            <Badge
              variant={isQuickFilterActive('remote') ? 'default' : 'outline'}
              className="cursor-pointer rounded-full px-3 py-1.5 text-xs hover:bg-primary/10 transition-colors"
              onClick={() => handleQuickFilter('remote')}
            >
              <Wifi className="w-3.5 h-3.5 mr-1.5" />
              Remote
            </Badge>
          </div>
          <ScrollBar orientation="horizontal" className="hidden" />
        </ScrollArea>
      </div>

      {/* Category Chips */}
      <div className="px-4 py-3 border-b border-border">
        <ScrollArea className="w-full whitespace-nowrap">
          <div className="flex gap-2">
            <Badge
              variant={!filters.categorySlug ? 'default' : 'outline'}
              className="cursor-pointer rounded-full px-3 py-1.5 text-xs hover:bg-primary/10 transition-colors"
              onClick={() => {
                updateFilter('categorySlug', '');
                setSelectedCategories([]);
              }}
            >
              All Categories
            </Badge>
            {categories.map((category) => {
              const IconComponent = getCategoryIcon(category.icon);
              return (
                <Badge
                  key={category.id}
                  variant={filters.categorySlug === category.slug ? 'default' : 'outline'}
                  className="cursor-pointer rounded-full px-3 py-1.5 text-xs hover:bg-primary/10 transition-colors"
                  onClick={() => {
                    updateFilter('categorySlug', category.slug);
                    setSelectedCategories([category.slug]);
                  }}
                >
                  <IconComponent className="w-3.5 h-3.5 mr-1.5" />
                  {category.name}
                </Badge>
              );
            })}
          </div>
          <ScrollBar orientation="horizontal" className="hidden" />
        </ScrollArea>
      </div>

      {/* Tasks Content */}
      <div className="py-4 space-y-6">
        {tasksLoading ? (
          <TaskListSkeleton />
        ) : filteredTasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 px-4">
            <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-4">
              <Search className="w-10 h-10 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">No tasks found</h3>
            <p className="text-sm text-muted-foreground text-center mb-6">
              Try adjusting your filters or search query
            </p>
            {activeFiltersCount > 0 && (
              <Button variant="outline" onClick={clearFilters}>
                Clear All Filters
              </Button>
            )}
            {profile?.role === 'client' && (
              <Button onClick={() => navigate('/post-task')} className="mt-4">
                <Plus className="w-4 h-4 mr-2" />
                Post a Task
              </Button>
            )}
          </div>
        ) : (
          <>
            {/* When filters are active, only show filtered results */}
            {activeFiltersCount > 0 ? (
              <div className="space-y-3 px-4">
                {paginatedTasks.map((task) => (
                  <div key={task.id} onClick={() => navigate(`/tasks/${task.id}`)}>
                    <TaskCard
                      title={task.title}
                      description={task.description}
                      budget={`R${task.budget}`}
                      distance={task.location || undefined}
                      category={(task as any).service_subcategories?.name || task.category || 'General'}
                      urgency={task.is_urgent ? 'urgent' : 'normal'}
                      status="Open"
                      postedAt={new Date(task.created_at)}
                      image={task.attachments?.[0]}
                    />
                  </div>
                ))}
                
                {/* Pagination Controls */}
                {totalPages > 1 && (
                  <div className="flex justify-center pt-4">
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
              </div>
            ) : (
              <>
                {/* Trending Tasks */}
                {trendingTasks.length > 0 && (
                  <div className="space-y-3">
                    <div className="px-4 flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-primary" />
                      <h2 className="text-sm font-semibold text-foreground">Trending Tasks</h2>
                    </div>
                    <div className="space-y-3 px-4">
                      {trendingTasks.map((task) => (
                        <div key={task.id} onClick={() => navigate(`/tasks/${task.id}`)}>
                          <TaskCard
                            title={task.title}
                            description={task.description}
                            budget={`R${task.budget}`}
                            distance={task.location || undefined}
                            category={(task as any).service_subcategories?.name || task.category || 'General'}
                            urgency={task.is_urgent ? 'urgent' : 'normal'}
                            status="Open"
                            postedAt={new Date(task.created_at)}
                            image={task.attachments?.[0]}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Tasks Near You */}
                {nearbyTasks.length > 0 && (
                  <div className="space-y-3">
                    <div className="px-4 flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-primary" />
                      <h2 className="text-sm font-semibold text-foreground">Tasks Near You</h2>
                    </div>
                    <div className="space-y-3 px-4">
                      {nearbyTasks.map((task) => (
                        <div key={task.id} onClick={() => navigate(`/tasks/${task.id}`)}>
                          <TaskCard
                            title={task.title}
                            description={task.description}
                            budget={`R${task.budget}`}
                            distance={task.location || undefined}
                            category={(task as any).service_subcategories?.name || task.category || 'General'}
                            urgency={task.is_urgent ? 'urgent' : 'normal'}
                            status="Open"
                            postedAt={new Date(task.created_at)}
                            image={task.attachments?.[0]}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* All Open Tasks */}
                <div className="space-y-3">
                  <div className="px-4 flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-foreground">
                      All Open Tasks ({filteredTasks.length} available)
                    </h2>
                  </div>
                  <div className="space-y-3 px-4">
                    {paginatedTasks.map((task) => (
                      <div key={task.id} onClick={() => navigate(`/tasks/${task.id}`)}>
                        <TaskCard
                          title={task.title}
                          description={task.description}
                          budget={`R${task.budget}`}
                          distance={task.location || undefined}
                          category={(task as any).service_subcategories?.name || task.category || 'General'}
                          urgency={task.is_urgent ? 'urgent' : 'normal'}
                          status="Open"
                          postedAt={new Date(task.created_at)}
                          image={task.attachments?.[0]}
                        />
                      </div>
                    ))}
                  </div>
                  
                  {/* Pagination Controls */}
                  {totalPages > 1 && (
                    <div className="flex justify-center pt-4">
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
                </div>
              </>
            )}

            {/* Post Task CTA for Clients */}
            {profile?.role === 'client' && (
              <div className="px-4 pt-2">
                <Button 
                  onClick={() => navigate('/post-task')} 
                  className="w-full"
                  variant="outline"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Post Your Own Task
                </Button>
              </div>
            )}
          </>
        )}
      </div>

      <BottomNav />
    </div>
  );
}