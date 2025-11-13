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
    <div className="min-h-screen pb-24">
      <TopNav userName="Ntsako" />

      <main className="max-w-lg mx-auto px-4 py-6 space-y-8">
        {/* Greeting */}
        <div className="animate-fade-in">
          <h1 className="text-3xl font-bold text-foreground">
            Hi Ntsako 👋
          </h1>
          <p className="text-muted-foreground mt-1">
            What can we help you with today?
          </p>
        </div>

        {/* Banner Carousel */}
        <BannerCarousel />

        {/* Quick Actions */}
        <section>
          <h2 className="text-lg font-bold text-foreground mb-4">
            Quick Actions
          </h2>
          <QuickActions />
        </section>

        {/* Recommended Taskers */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-foreground">
              Recommended Taskers
            </h2>
            <button className="text-primary text-sm font-semibold flex items-center gap-1">
              See All
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide snap-x snap-mandatory">
            {recommendedTaskers.map((tasker) => (
              <div key={tasker.name} className="snap-start shrink-0 w-72">
                <TaskerCard {...tasker} />
              </div>
            ))}
          </div>
        </section>

        {/* Active Tasks */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-foreground">
              Your Active Tasks
            </h2>
            <button className="text-primary text-sm font-semibold flex items-center gap-1">
              View All
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide snap-x snap-mandatory">
            {activeTasks.map((task) => (
              <div key={task.title} className="snap-start shrink-0 w-80">
                <div className="bg-card rounded-3xl shadow-card border border-border/50 p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-semibold text-foreground">
                        {task.title}
                      </h3>
                      <p className="text-sm text-muted-foreground mt-1">
                        {task.description}
                      </p>
                    </div>
                    {task.escrowFunded && (
                      <Badge
                        variant="default"
                        className="bg-accent text-accent-foreground rounded-full"
                      >
                        Funded ✓
                      </Badge>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="rounded-full">
                      {task.status}
                    </Badge>
                    <span className="text-sm font-semibold text-primary">
                      {task.budget}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Categories */}
        <section>
          <h2 className="text-lg font-bold text-foreground mb-4">
            Browse Categories
          </h2>

          <div className="grid grid-cols-2 gap-3">
            {categories.map((category) => {
              const Icon = category.icon;
              return (
                <button
                  key={category.label}
                  className="bg-card rounded-2xl shadow-card border border-border/50 p-4 text-left transition-smooth hover:shadow-elevated hover:scale-105"
                >
                  <Icon className={`w-7 h-7 mb-2 ${category.color}`} />
                  <span className="text-sm font-semibold text-foreground">
                    {category.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Promotional Banners */}
        <section className="space-y-3">
          <div className="gradient-primary rounded-2xl p-5 text-white">
            <h3 className="font-bold text-lg mb-1">
              TradeSafe Escrow
            </h3>
            <p className="text-sm text-white/90">
              Secure. Simple. Your money is protected.
            </p>
          </div>

          <div className="gradient-coral rounded-2xl p-5 text-white">
            <h3 className="font-bold text-lg mb-1">
              Refer a friend
            </h3>
            <p className="text-sm text-white/90">
              Share Taskigate and earn R50 per referral!
            </p>
          </div>
        </section>
      </main>

      <BottomNav />
    </div>
  );
}
