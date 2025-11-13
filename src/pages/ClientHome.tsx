import { TopNav } from "@/components/TopNav";
import { BottomNav } from "@/components/BottomNav";
import { BannerCarousel } from "@/components/BannerCarousel";
import { QuickActions } from "@/components/QuickActions";
import { TaskerCard } from "@/components/TaskerCard";
import { TaskCard } from "@/components/TaskCard";
import {
  Wrench,
  Car,
  Sparkles,
  Package,
  Monitor,
  Leaf,
  ChevronRight,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

const recommendedTaskers = [
  {
    name: "Thabo Mokoena",
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Thabo",
    skills: ["Handyman", "Plumbing"],
    rating: 4.9,
    reviewCount: 120,
    rate: "R300/hr",
    distance: "2.1 km",
    verified: true,
  },
  {
    name: "Sarah van Zyl",
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah",
    skills: ["Electrician", "Solar"],
    rating: 4.8,
    reviewCount: 89,
    rate: "R350/hr",
    distance: "3.5 km",
    verified: true,
  },
  {
    name: "Michael Dlamini",
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Michael",
    skills: ["Carpentry", "Furniture"],
    rating: 4.7,
    reviewCount: 67,
    rate: "R280/hr",
    distance: "1.8 km",
    verified: true,
  },
];

const activeTasks = [
  {
    title: "Fix leaking kitchen tap",
    description: "Urgent repair needed",
    budget: "R250-R400",
    category: "Plumbing",
    status: "In Progress",
    escrowFunded: true,
  },
  {
    title: "Garden maintenance",
    description: "Lawn mowing and hedge trimming",
    budget: "R500-R700",
    category: "Gardening",
    status: "Awaiting Review",
    escrowFunded: true,
  },
];

const categories = [
  { icon: Wrench, label: "Home Maintenance", color: "text-primary" },
  { icon: Car, label: "Car Care", color: "text-coral" },
  { icon: Sparkles, label: "Beauty & Wellness", color: "text-secondary" },
  { icon: Package, label: "Delivery & Moving", color: "text-accent" },
  { icon: Monitor, label: "Tech Support", color: "text-primary" },
  { icon: Leaf, label: "Garden & Outdoor", color: "text-accent" },
];

export default function ClientHome() {
  return (
    <div className="min-h-screen pb-16">
      <TopNav userName="Ntsako" />

      <main className="max-w-lg mx-auto px-4 py-4 space-y-4">
        {/* Greeting */}
        <div className="animate-fade-in">
          <h1 className="text-xl font-bold text-foreground">
            Hi Ntsako 👋
          </h1>
        </div>

        {/* Banner Carousel */}
        <BannerCarousel />

        {/* Quick Actions */}
        <section>
          <QuickActions />
        </section>

        {/* Recommended Taskers */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-foreground m-0">
              Recommended Taskers
            </h2>
            <button className="text-accent-foreground text-xs font-semibold flex items-center gap-1">
              See all
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide snap-x snap-mandatory -mx-4 px-4">
            {recommendedTaskers.map((tasker) => (
              <div key={tasker.name} className="snap-start shrink-0 w-[42%]">
                <TaskerCard {...tasker} />
              </div>
            ))}
          </div>
        </section>

        {/* Active Tasks */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-foreground m-0">
              Your Active Tasks
            </h2>
            <button className="text-accent-foreground text-xs font-semibold flex items-center gap-1">
              View all
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>

          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide snap-x snap-mandatory">
            {activeTasks.map((task) => (
              <div key={task.title} className="snap-start shrink-0 w-[75%]">
                <div className="bg-card rounded-2xl shadow-card border border-border p-3 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-sm text-foreground flex-1">
                      {task.title}
                    </h3>
                    <Badge
                      variant="secondary"
                      className="rounded-full text-[10px] px-2 py-0.5"
                    >
                      {task.status}
                    </Badge>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    {task.escrowFunded && (
                      <Badge
                        variant="accent"
                        className="rounded-full text-[10px] px-2 py-0.5"
                      >
                        In Escrow
                      </Badge>
                    )}
                    <span className="text-xs text-muted-foreground">
                      Budget <span className="font-semibold text-foreground">{task.budget}</span>
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full overflow-hidden">
                      <img src="https://app.banani.co/avatar4.jpg" alt="tasker" className="w-full h-full object-cover" />
                    </div>
                    <span className="text-xs text-muted-foreground">with Thabo • 2 days ago</span>
                  </div>

                  <button className="w-full py-2 px-3 rounded-full border border-border bg-secondary text-secondary-foreground font-medium text-xs">
                    View Details
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Categories */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-foreground m-0">Suggested Categories</h2>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {categories.slice(0, 3).map((category) => {
              const Icon = category.icon;
              return (
                <button
                  key={category.label}
                  className="bg-card rounded-2xl shadow-card border border-border p-3 text-left transition-smooth hover:shadow-elevated hover:scale-105"
                >
                  <div className="flex items-center gap-1 mb-2">
                    <Icon className={`w-5 h-5 ${category.color}`} />
                  </div>
                  <h3 className="text-xs font-semibold text-foreground leading-tight mb-0.5">
                    {category.label}
                  </h3>
                  <p className="text-[10px] text-muted-foreground">
                    {category.label === "Home Maintenance" && "Repairs, plumbing"}
                    {category.label === "Car Care" && "Service"}
                    {category.label === "Beauty & Wellness" && "Hair, nails"}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Promotional Banners */}
        <section className="grid grid-cols-2 gap-2">
          <div className="gradient-primary rounded-2xl p-3 border border-border">
            <h3 className="font-semibold text-xs text-foreground mb-1">
              TradeSafe Escrow
            </h3>
            <p className="text-[10px] text-muted-foreground">
              Secure payments.
            </p>
          </div>

          <div className="gradient-tertiary rounded-2xl p-3 border border-border">
            <h3 className="font-semibold text-xs text-foreground mb-1">
              KYC verified?
            </h3>
            <p className="text-[10px] text-muted-foreground">
              Priority taskers.
            </p>
          </div>

          <div className="gradient-secondary rounded-2xl p-3 border border-border col-span-1">
            <h3 className="font-semibold text-xs text-foreground mb-1">
              Refer: Earn R50
            </h3>
            <p className="text-[10px] text-muted-foreground">
              Get rewarded.
            </p>
          </div>
        </section>

        {/* Loading Skeleton */}
        <section className="space-y-2">
          <h3 className="text-xs font-semibold text-foreground">Loading more for you</h3>
          <div className="shimmer bg-muted h-12 rounded-2xl"></div>
          <div className="shimmer bg-muted h-12 rounded-2xl"></div>
        </section>
      </main>

      <BottomNav />
    </div>
  );
}
