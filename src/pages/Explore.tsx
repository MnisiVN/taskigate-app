import { BottomNav } from "@/components/BottomNav";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import { Search, Mic, SlidersHorizontal, Droplets, Lightbulb, Sparkles, Scissors, Laptop, Plus } from "lucide-react";
import { useServiceCategories } from "@/hooks/useServiceCategories";
import { useOpenTasks } from "@/hooks/useTasks";
import { useTopTaskers } from "@/hooks/useProfile";
import { getCategoryIcon } from "@/lib/iconMapping";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDistanceToNow } from "date-fns";

const chipFilters = [
  { label: "Trending" },
  { label: "New Tasks" },
  { label: "Top Rated" },
  { label: "Nearby" },
  { label: "Remote Only" },
];

const heroSlides = [
  { emoji: "🧰", title: "Home Repairs near you", subtitle: "Book verified pros.", gradient: "gradient-quaternary" },
  { emoji: "💅", title: "Beauty & Wellness at home", subtitle: "Explore trusted taskers.", gradient: "gradient-secondary" },
  { emoji: "🚚", title: "Delivery & Moving made simple", subtitle: "Post in minutes.", gradient: "gradient-secondary" },
  { emoji: "💳", title: "TradeSafe Escrow", subtitle: "Always secure, always fair.", gradient: "gradient-quaternary" },
];

const offers = [
  { emoji: "🎁", title: "Refer a friend", subtitle: "Earn R50 instantly.", gradient: "gradient-quaternary" },
  { emoji: "🔒", title: "KYC verified?", subtitle: "Get priority bidding.", gradient: "gradient-secondary" },
  { emoji: "💰", title: "Complete 3 tasks", subtitle: "Get R100 reward.", gradient: "gradient-tertiary" },
];

const popularServices = [
  { icon: Droplets, label: "Fix Leaks", category: "Plumbing" },
  { icon: Lightbulb, label: "Install Lights", category: "Electrical" },
  { icon: Sparkles, label: "Deep Cleaning", category: "Home" },
  { icon: Scissors, label: "Hair & Makeup", category: "Beauty" },
  { icon: Laptop, label: "PC Setup", category: "IT Support" },
];

const skills = ["Cleaning", "Plumbing", "Tutoring", "Moving", "Hair", "Nails", "Gardening", "IT Support", "Painting", "Carpentry"];

export default function Explore() {
  const { categories: dbCategories, loading: categoriesLoading } = useServiceCategories();
  const { tasks: openTasks, loading: tasksLoading } = useOpenTasks();
  const { taskers: topTaskers, loading: taskersLoading } = useTopTaskers(3);
  return (
    <div className="min-h-screen pb-20 relative">
      {/* Discover Header */}
      <div className="bg-primary-solid px-3 py-3 flex flex-col gap-2.5 border-b border-border">
        <div className="flex items-center gap-2">
          <div className="flex-1 flex items-center gap-2 bg-card border border-border rounded-2xl px-3 py-2.5">
            <Search className="w-[18px] h-[18px] text-muted-foreground" />
            <span className="text-[13px] text-muted-foreground flex-1">Search by category, skill, or keyword…</span>
            <Mic className="w-[18px] h-[18px] text-muted-foreground" />
          </div>
          <button className="p-2.5 border border-border rounded-lg bg-card active:scale-95 transition-transform">
            <SlidersHorizontal className="w-[18px] h-[18px] text-foreground" />
          </button>
        </div>
        
        {/* Chip Row */}
        <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-0.5">
          {chipFilters.map((chip, idx) => (
            <Badge
              key={idx}
              variant="outline"
              className="rounded-lg px-2.5 py-2 text-xs font-medium whitespace-nowrap cursor-pointer active:scale-95 transition-transform text-primary-foreground border-primary-foreground/20"
            >
              {chip.label}
            </Badge>
          ))}
        </div>
      </div>

      <main className="max-w-lg mx-auto flex flex-col gap-3 py-3">
        {/* Hero Banners */}
        <div className="flex gap-2.5 overflow-x-auto scrollbar-hide px-3 pb-1">
          {heroSlides.map((slide, idx) => (
            <button
              key={idx}
              className={`min-w-[280px] flex-shrink-0 ${slide.gradient} border border-border rounded-2xl p-3 flex items-center justify-between gap-2.5 active:scale-[0.98] transition-transform`}
            >
              <div className="flex flex-col gap-1.5 text-left">
                <div className="text-[13px] font-semibold text-primary-foreground">{slide.emoji} {slide.title}</div>
                <div className="text-xs text-primary-foreground/90">{slide.subtitle}</div>
              </div>
              <div className="px-2 py-1.5 rounded-lg border border-border bg-card text-xs font-semibold whitespace-nowrap">
                Explore Now →
              </div>
            </button>
          ))}
        </div>

        {/* Trending Categories */}
        <div className="flex items-center justify-between px-3 py-2 border-t border-border">
          <h2 className="text-[15px] font-semibold">Trending Categories 🔥</h2>
          <span className="text-xs text-muted-foreground">Browse all</span>
        </div>
        <div className="grid grid-cols-3 gap-2 px-3">
          {categoriesLoading ? (
            Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-[92px] rounded-lg" />
            ))
          ) : dbCategories.length > 0 ? (
            dbCategories.slice(0, 6).map((cat) => {
              const Icon = getCategoryIcon(cat.icon);
              return (
                <button
                  key={cat.id}
                  className="h-[92px] border border-border rounded-lg bg-primary/5 hover:bg-primary/10 active:scale-[0.98] transition-all flex flex-col items-center justify-center gap-2 p-2"
                >
                  <Icon className="w-8 h-8 text-primary" />
                  <div className="text-xs font-semibold text-foreground text-center leading-tight">{cat.name}</div>
                </button>
              );
            })
          ) : (
            <div className="col-span-3 text-center py-4 text-muted-foreground text-sm">
              No categories available
            </div>
          )}
        </div>

        {/* Featured Taskers */}
        <div className="flex items-center justify-between px-3 py-2 border-t border-border">
          <h2 className="text-[15px] font-semibold">Featured Taskers ⭐</h2>
          <span className="text-xs text-muted-foreground">See all</span>
        </div>
        <div className="flex gap-2.5 overflow-x-auto scrollbar-hide px-3 pb-1">
          {taskersLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="min-w-[220px] h-[180px] rounded-lg" />
            ))
          ) : topTaskers.length > 0 ? (
            topTaskers.map((tasker) => (
              <div key={tasker.id} className="min-w-[220px] bg-card border border-border rounded-lg p-2.5 flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <Avatar className="w-12 h-12 border-2 border-primary">
                    <AvatarImage src={tasker.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${tasker.user_id}`} />
                  </Avatar>
                  <div className="flex flex-col gap-0.5">
                    <div className="text-[13px] font-semibold">{tasker.first_name} {tasker.last_name?.charAt(0)}.</div>
                    <div className="text-xs text-muted-foreground">{tasker.location || 'South Africa'}</div>
                  </div>
                </div>
                <div className="text-xs">⭐ {tasker.rating?.toFixed(1) || '0.0'} ({tasker.total_reviews || 0})</div>
                <div className="flex gap-1.5 flex-wrap">
                  {tasker.kyc_status === 'verified' && (
                    <Badge className="text-[11px] px-1.5 py-0.5 bg-success text-success-foreground">✅ Verified</Badge>
                  )}
                  {(tasker.rating || 0) >= 4.5 && (
                    <Badge className="text-[11px] px-1.5 py-0.5 bg-secondary text-secondary-foreground">Top Rated</Badge>
                  )}
                </div>
                <button className="self-start px-2 py-1.5 rounded-lg border border-primary bg-primary text-primary-foreground text-xs font-semibold active:scale-95 transition-transform">
                  View Profile
                </button>
              </div>
            ))
          ) : (
            <div className="min-w-[220px] text-center py-4 text-muted-foreground text-sm">
              No featured taskers yet
            </div>
          )}
        </div>

        {/* Offers & Promotions */}
        <div className="flex items-center justify-between px-3 py-2 border-t border-border">
          <h2 className="text-[15px] font-semibold">Offers & Promotions 💸</h2>
          <span className="text-xs text-muted-foreground">Limited</span>
        </div>
        <div className="flex gap-2.5 overflow-x-auto scrollbar-hide px-3 pb-1">
          {offers.map((offer, idx) => (
            <button
              key={idx}
              className={`min-w-[260px] ${offer.gradient} border border-border rounded-2xl p-3 flex items-center justify-between gap-2 active:scale-[0.98] transition-transform`}
            >
              <div className="flex flex-col gap-1 text-left">
                <div className="text-[13px] font-semibold text-primary-foreground">{offer.emoji} {offer.title}</div>
                <div className="text-xs text-primary-foreground/90">{offer.subtitle}</div>
              </div>
              <div className="px-2 py-1.5 rounded-lg border border-border bg-card text-xs font-semibold whitespace-nowrap">
                Claim →
              </div>
            </button>
          ))}
        </div>

        {/* New Tasks Grid */}
        <div className="flex items-center justify-between px-3 py-2 border-t border-border">
          <h2 className="text-[15px] font-semibold">New Tasks Near You 📍</h2>
          <span className="text-xs text-muted-foreground">Updated just now</span>
        </div>
        <div className="grid grid-cols-2 gap-2 px-3">
          {tasksLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-[280px] rounded-lg" />
            ))
          ) : openTasks.length > 0 ? (
            openTasks.slice(0, 4).map((task) => (
              <div key={task.id} className="bg-card border border-border rounded-lg overflow-hidden">
                <div className="w-full h-[92px] border-b border-border bg-muted flex items-center justify-center">
                  <span className="text-4xl">{task.category?.includes('Home') ? '🏠' : task.category?.includes('Tech') ? '💻' : task.category?.includes('Clean') ? '🧹' : '🔧'}</span>
                </div>
                <div className="p-2 flex flex-col gap-1.5">
                  <div className="text-[13px] font-semibold leading-tight line-clamp-2">{task.title}</div>
                  <div className="text-[11px] text-muted-foreground">
                    {task.location || 'Remote'} • {formatDistanceToNow(new Date(task.created_at), { addSuffix: true })}
                  </div>
                  <div className="text-xs font-semibold">R{task.budget.toFixed(0)} {task.budget_type === 'fixed' ? '• Fixed' : task.budget_type === 'hourly' ? '• /hr' : ''}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {task.is_urgent && (
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0.5 bg-warning text-warning-foreground">
                        Urgent
                      </Badge>
                    )}
                    {task.category && (
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0.5">
                        {task.category}
                      </Badge>
                    )}
                    {task.bid_count > 0 && (
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0.5">
                        {task.bid_count} bids
                      </Badge>
                    )}
                  </div>
                  <button className="mt-1 px-2 py-2 rounded-lg border border-primary bg-primary text-primary-foreground text-xs font-medium text-center active:scale-95 transition-transform">
                    Bid Now
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="col-span-2 text-center py-8 text-muted-foreground text-sm">
              No open tasks available yet
            </div>
          )}
        </div>

        {/* Popular Services */}
        <div className="flex items-center justify-between px-3 py-2 border-t border-border">
          <h2 className="text-[15px] font-semibold">Popular Right Now 💥</h2>
          <span className="text-xs text-muted-foreground">More</span>
        </div>
        <div className="flex gap-2 overflow-x-auto scrollbar-hide px-3 pb-1">
          {popularServices.map((service, idx) => {
            const Icon = service.icon;
            return (
              <button
                key={idx}
                className="min-w-[140px] bg-card border border-border rounded-lg p-2 flex flex-col gap-1.5 active:scale-95 transition-transform"
              >
                <div className="flex items-center gap-1.5 text-[13px] font-semibold">
                  <Icon className="w-[18px] h-[18px]" />
                  <span>{service.label}</span>
                </div>
                <div className="text-[11px] text-muted-foreground text-left">{service.category}</div>
              </button>
            );
          })}
        </div>

        {/* Location Awareness */}
        <div className="mx-3 gradient-secondary border border-border rounded-2xl p-3 flex items-center justify-between gap-2">
          <div className="text-[13px] font-semibold flex-1 text-primary-foreground">
            📍 You're browsing from Johannesburg. See what's trending nearby?
          </div>
          <div className="flex gap-2 flex-shrink-0">
            <button className="px-2.5 py-2 rounded-lg border border-primary bg-primary text-primary-foreground text-xs font-semibold whitespace-nowrap active:scale-95 transition-transform">
              View Local
            </button>
            <button className="px-2.5 py-2 rounded-lg border border-border bg-card text-xs font-semibold whitespace-nowrap active:scale-95 transition-transform">
              Change
            </button>
          </div>
        </div>

        {/* Skills Tag Cloud */}
        <div className="flex items-center justify-between px-3 py-2 border-t border-border">
          <h2 className="text-[15px] font-semibold">Explore by Skills</h2>
          <span className="text-xs text-muted-foreground">Tap to filter</span>
        </div>
        <div className="flex flex-wrap gap-2 px-3 pb-2">
          {skills.map((skill, idx) => (
            <button
              key={idx}
              className="px-2.5 py-2 rounded-lg border border-border bg-card text-xs font-medium active:scale-95 transition-transform hover:bg-muted/50"
            >
              {skill}
            </button>
          ))}
        </div>
      </main>

      {/* FAB */}
      <button className="fixed right-4 bottom-[88px] w-12 h-12 rounded-full gradient-primary border border-border flex items-center justify-center shadow-lg active:scale-95 transition-transform z-40">
        <Plus className="w-5 h-5 text-primary-foreground" />
      </button>

      <BottomNav />
    </div>
  );
}
