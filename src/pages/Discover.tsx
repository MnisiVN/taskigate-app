import { useServiceCategories } from "@/hooks/useServiceCategories";
import { useOpenTasks } from "@/hooks/useTasks";
import { useTaskSearch } from "@/hooks/useTaskSearch";
import { useAuth } from "@/contexts/AuthContext";
import { TaskCard } from "@/components/TaskCard";
import { getCategoryIcon } from "@/lib/iconMapping";
import { BottomNav } from "@/components/BottomNav";

import { CategorySkeleton, TaskListSkeleton } from "@/components/discover/DiscoverSkeleton";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Search, Mic, SlidersHorizontal, TrendingUp, Sparkles, Clock, Wifi, Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useMemo } from "react";

export default function Discover() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { categories, loading: categoriesLoading } = useServiceCategories();
  const { tasks, loading: tasksLoading } = useOpenTasks();
  const { filters, filteredTasks, updateFilter, clearFilters, activeFiltersCount } = useTaskSearch(tasks);

  // Group tasks by sections
  const { trendingTasks, newTasks, allTasks } = useMemo(() => {
    const now = new Date();
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    
    const trending = filteredTasks
      .filter(task => (task.bid_count || 0) >= 2)
      .slice(0, 5);
    
    const recent = filteredTasks
      .filter(task => new Date(task.created_at) > oneDayAgo)
      .slice(0, 5);
    
    return {
      trendingTasks: trending,
      newTasks: recent,
      allTasks: filteredTasks
    };
  }, [filteredTasks]);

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
    <div className="min-h-screen pb-20 relative bg-background">
      {/* Header with Search & Filter */}
      <div className="bg-primary-solid px-3 py-3 flex flex-col gap-2.5 border-b border-border sticky top-0 z-20">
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
                <SheetTitle>Filter Tasks</SheetTitle>
              </SheetHeader>
              
              <div className="space-y-6 mt-6">
                {/* Category Filter */}
                <div>
                  <Label className="mb-3 block text-sm font-semibold">Category</Label>
                  <div className="grid grid-cols-2 gap-2">
                    <Button 
                      variant={filters.categorySlug === '' ? 'default' : 'outline'} 
                      size="sm" 
                      onClick={() => updateFilter('categorySlug', '')}
                      className="text-xs"
                    >
                      All Categories
                    </Button>
                    {categories.map((cat) => {
                      const Icon = getCategoryIcon(cat.icon);
                      return (
                        <Button 
                          key={cat.id} 
                          variant={filters.categorySlug === cat.slug ? 'default' : 'outline'} 
                          size="sm" 
                          onClick={() => updateFilter('categorySlug', cat.slug)}
                          className="text-xs justify-start gap-2"
                        >
                          <Icon className="w-3.5 h-3.5" />
                          {cat.name}
                        </Button>
                      );
                    })}
                  </div>
                </div>

                {/* Budget Filter */}
                <div>
                  <Label className="mb-3 block text-sm font-semibold">
                    Budget: R{filters.minBudget} - R{filters.maxBudget}
                  </Label>
                  <Slider 
                    min={0} 
                    max={10000} 
                    step={100} 
                    value={[filters.minBudget, filters.maxBudget]} 
                    onValueChange={([min, max]) => {
                      updateFilter('minBudget', min);
                      updateFilter('maxBudget', max);
                    }} 
                    className="mt-2"
                  />
                </div>

                {/* Sort By */}
                <div>
                  <Label className="mb-3 block text-sm font-semibold">Sort By</Label>
                  <RadioGroup value={filters.sortBy} onValueChange={(value: any) => updateFilter('sortBy', value)}>
                    <div className="flex items-center space-x-2 py-2">
                      <RadioGroupItem value="newest" id="newest" />
                      <Label htmlFor="newest" className="font-normal cursor-pointer">Newest First</Label>
                    </div>
                    <div className="flex items-center space-x-2 py-2">
                      <RadioGroupItem value="budget_high" id="budget_high" />
                      <Label htmlFor="budget_high" className="font-normal cursor-pointer">Highest Budget</Label>
                    </div>
                    <div className="flex items-center space-x-2 py-2">
                      <RadioGroupItem value="budget_low" id="budget_low" />
                      <Label htmlFor="budget_low" className="font-normal cursor-pointer">Lowest Budget</Label>
                    </div>
                    <div className="flex items-center space-x-2 py-2">
                      <RadioGroupItem value="most_bids" id="most_bids" />
                      <Label htmlFor="most_bids" className="font-normal cursor-pointer">Most Popular</Label>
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

      {/* Categories - Horizontal Scroll */}
      <div className="border-b border-border">
        {categoriesLoading ? (
          <CategorySkeleton />
        ) : (
          <ScrollArea className="w-full whitespace-nowrap">
            <div className="flex gap-2 px-4 py-3">
              {categories.map((cat) => {
                const Icon = getCategoryIcon(cat.icon);
                const isSelected = filters.categorySlug === cat.slug;
                
                return (
                  <button
                    key={cat.id}
                    onClick={() => updateFilter('categorySlug', isSelected ? '' : cat.slug)}
                    className={cn(
                      "inline-flex flex-row items-center gap-2 px-3 py-2 rounded-full border transition-all",
                      isSelected 
                        ? "bg-primary border-primary text-primary-foreground" 
                        : "bg-background border-border hover:border-primary/50"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="text-xs font-medium whitespace-nowrap">
                      {cat.name}
                    </span>
                  </button>
                );
              })}
            </div>
            <ScrollBar orientation="horizontal" className="hidden" />
          </ScrollArea>
        )}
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
                        category={task.category || 'General'}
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

            {/* New Tasks */}
            {newTasks.length > 0 && (
              <div className="space-y-3">
                <div className="px-4 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-primary" />
                  <h2 className="text-sm font-semibold text-foreground">New Tasks</h2>
                </div>
                <div className="space-y-3 px-4">
                  {newTasks.map((task) => (
                    <div key={task.id} onClick={() => navigate(`/tasks/${task.id}`)}>
                      <TaskCard
                        title={task.title}
                        description={task.description}
                        budget={`R${task.budget}`}
                        distance={task.location || undefined}
                        category={task.category || 'General'}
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
            {filteredTasks.length > 0 && (
              <div className="space-y-3">
                <div className="px-4 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-foreground">
                    Tasks Near You ({filteredTasks.length} available)
                  </h2>
                </div>
                <div className="space-y-3 px-4">
                  {allTasks.map((task) => (
                    <div key={task.id} onClick={() => navigate(`/tasks/${task.id}`)}>
                      <TaskCard
                        title={task.title}
                        description={task.description}
                        budget={`R${task.budget}`}
                        distance={task.location || undefined}
                        category={task.category || 'General'}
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
            {tasks.length > 0 && (
              <div className="space-y-3">
                <div className="px-4 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-foreground">
                    All Open Tasks ({tasks.length} available)
                  </h2>
                </div>
                <div className="space-y-3 px-4">
                  {tasks.map((task) => (
                    <div key={task.id} onClick={() => navigate(`/tasks/${task.id}`)}>
                      <TaskCard
                        title={task.title}
                        description={task.description}
                        budget={`R${task.budget}`}
                        distance={task.location || undefined}
                        category={task.category || 'General'}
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