import { useServiceCategories } from "@/hooks/useServiceCategories";
import { useOpenTasks } from "@/hooks/useTasks";
import { useTopTaskers } from "@/hooks/useProfile";
import { useTaskSearch } from "@/hooks/useTaskSearch";
import { useAuth } from "@/contexts/AuthContext";
import { TaskCard } from "@/components/TaskCard";
import { TaskerCard } from "@/components/TaskerCard";
import { BottomNav } from "@/components/BottomNav";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Search, Filter, X, Plus, Mic, SlidersHorizontal } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function Explore() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { categories, loading: categoriesLoading } = useServiceCategories();
  const { tasks, loading: tasksLoading } = useOpenTasks();
  const { taskers, loading: taskersLoading } = useTopTaskers(6);
  const { filters, filteredTasks, updateFilter, clearFilters, activeFiltersCount } = useTaskSearch(tasks);

  return (
    <div className="min-h-screen pb-20 relative bg-background">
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
              <SheetHeader><SheetTitle>Filter Tasks</SheetTitle></SheetHeader>
              <div className="space-y-6 mt-6">
                <div>
                  <Label className="mb-3 block">Category</Label>
                  <div className="grid grid-cols-2 gap-2">
                    <Button variant={filters.categorySlug === '' ? 'default' : 'outline'} size="sm" onClick={() => updateFilter('categorySlug', '')}>All</Button>
                    {categories.map((cat) => (
                      <Button key={cat.id} variant={filters.categorySlug === cat.slug ? 'default' : 'outline'} size="sm" onClick={() => updateFilter('categorySlug', cat.slug)}>{cat.name}</Button>
                    ))}
                  </div>
                </div>
                <div>
                  <Label className="mb-3 block">Budget: R{filters.minBudget} - R{filters.maxBudget}</Label>
                  <Slider min={0} max={10000} step={100} value={[filters.minBudget, filters.maxBudget]} onValueChange={([min, max]) => { updateFilter('minBudget', min); updateFilter('maxBudget', max); }} />
                </div>
                <div>
                  <Label className="mb-3 block">Sort By</Label>
                  <RadioGroup value={filters.sortBy} onValueChange={(value: any) => updateFilter('sortBy', value)}>
                    <div className="flex items-center space-x-2"><RadioGroupItem value="newest" id="newest" /><Label htmlFor="newest">Newest</Label></div>
                    <div className="flex items-center space-x-2"><RadioGroupItem value="popular" id="popular" /><Label htmlFor="popular">Popular</Label></div>
                    <div className="flex items-center space-x-2"><RadioGroupItem value="budget_high" id="budget-high" /><Label htmlFor="budget-high">Highest Budget</Label></div>
                  </RadioGroup>
                </div>
                <Button onClick={clearFilters} variant="outline" className="w-full"><X className="h-4 w-4 mr-2" />Clear Filters</Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
        
        <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-0.5">
          <Badge variant={filters.sortBy === 'popular' ? 'default' : 'outline'} className="rounded-lg px-2.5 py-2 text-xs cursor-pointer" onClick={() => updateFilter('sortBy', 'popular')}>Trending</Badge>
          <Badge variant={filters.sortBy === 'newest' ? 'default' : 'outline'} className="rounded-lg px-2.5 py-2 text-xs cursor-pointer" onClick={() => updateFilter('sortBy', 'newest')}>New</Badge>
          <Badge variant={filters.isUrgent === true ? 'default' : 'outline'} className="rounded-lg px-2.5 py-2 text-xs cursor-pointer" onClick={() => updateFilter('isUrgent', filters.isUrgent === true ? null : true)}>Urgent</Badge>
          <Badge variant={filters.locationType === 'remote' ? 'default' : 'outline'} className="rounded-lg px-2.5 py-2 text-xs cursor-pointer" onClick={() => updateFilter('locationType', filters.locationType === 'remote' ? '' : 'remote')}>Remote</Badge>
        </div>
      </div>

      <main className="max-w-lg mx-auto flex flex-col gap-3 py-3">
        <div className="px-3">
          <h2 className="text-base font-bold mb-2.5">Categories</h2>
          {categoriesLoading ? (
            <div className="grid grid-cols-3 gap-2.5">{[1,2,3,4,5,6].map((i) => (<Skeleton key={i} className="h-20 rounded-xl" />))}</div>
          ) : (
            <div className="grid grid-cols-3 gap-2.5">
              {categories.map((cat) => (
                <button key={cat.id} onClick={() => updateFilter('categorySlug', cat.slug)} className="bg-card rounded-xl p-3 text-center border border-border/50 hover:shadow-sm active:scale-95 transition-all">
                  <div className="text-3xl mb-1">{cat.icon}</div>
                  <p className="text-xs font-medium">{cat.name}</p>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="px-3">
          <h2 className="text-base font-bold mb-2.5">Top Taskers</h2>
          {taskersLoading ? (
            <div className="grid grid-cols-2 gap-2.5">{[1,2,3,4].map((i) => (<Skeleton key={i} className="h-32 rounded-xl" />))}</div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              {taskers.map((tasker) => (
                <div key={tasker.id} onClick={() => navigate(`/taskers/${tasker.user_id}`)} className="cursor-pointer">
                  <TaskerCard name={`${tasker.first_name} ${tasker.last_name}`} avatar={tasker.avatar_url || undefined} skills={[]} rating={tasker.rating || 0} reviewCount={tasker.total_reviews || 0} rate="R250" verified={tasker.kyc_status === 'verified'} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="px-3">
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-base font-bold">Available Tasks</h2>
            <span className="text-xs text-muted-foreground">{filteredTasks.length} tasks</span>
          </div>
          {tasksLoading ? (
            <div className="space-y-2.5">{[1,2,3].map((i) => (<Skeleton key={i} className="h-28 rounded-2xl" />))}</div>
          ) : filteredTasks.length === 0 ? (
            <div className="text-center py-12 bg-card rounded-2xl border border-border/50">
              <p className="text-sm text-muted-foreground mb-4">No tasks found</p>
              <Button variant="outline" size="sm" onClick={clearFilters}>Clear Filters</Button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredTasks.slice(0, 20).map((task) => (
                <div key={task.id} onClick={() => navigate(`/tasks/${task.id}`)} className="cursor-pointer">
                  <TaskCard title={task.title} description={task.description} budget={`R${task.budget}`} category={task.category || 'General'} urgency={task.is_urgent ? 'urgent' : 'normal'} status="Open" postedAt={new Date(task.created_at)} distance={task.location || undefined} />
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      <Button size="lg" onClick={() => profile?.role === 'client' ? navigate('/post-task') : window.scrollTo({ top: 0, behavior: 'smooth' })} className="fixed bottom-20 right-4 h-14 w-14 rounded-full shadow-elegant z-10">
        {profile?.role === 'client' ? <Plus className="h-6 w-6" /> : <Filter className="h-6 w-6" />}
      </Button>

      <BottomNav />
    </div>
  );
}
