import { TopNav } from "@/components/TopNav";
import { BottomNav } from "@/components/BottomNav";
import { TaskCard } from "@/components/TaskCard";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DollarSign,
  Wrench,
  TrendingUp,
  Star,
  Award,
  ChevronRight,
} from "lucide-react";

const stats = [
  { label: "Earnings", value: "R4,320", icon: DollarSign, color: "text-primary" },
  { label: "Tasks in Progress", value: "3", icon: Wrench, color: "text-accent" },
  { label: "Win Rate", value: "72%", icon: TrendingUp, color: "text-coral" },
  { label: "Rating", value: "4.8", icon: Star, color: "text-amber-500" },
];

const recommendedTasks = [
  {
    title: "Fix kitchen tap",
    description: "Leaking tap needs urgent repair in Sandton",
    budget: "R230-R400",
    distance: "2.4 km",
    category: "Plumbing",
    urgency: "urgent" as const,
    clientRating: 4.7,
    image: "https://images.unsplash.com/photo-1607472586893-edb57bdc0e39?w=300&h=300&fit=crop",
    status: "Open",
    postedAt: new Date(Date.now() - 1 * 60 * 60 * 1000), // 1 hour ago
  },
  {
    title: "Install ceiling fan",
    description: "Need electrician to install fan in bedroom",
    budget: "R350-R500",
    distance: "5.1 km",
    category: "Electrical",
    urgency: "normal" as const,
    clientRating: 4.9,
    image: "https://images.unsplash.com/photo-1604351324948-915a787e0c8e?w=300&h=300&fit=crop",
    status: "Open",
    postedAt: new Date(Date.now() - 4 * 60 * 60 * 1000), // 4 hours ago
  },
  {
    title: "Garden cleanup",
    description: "Full garden maintenance and lawn mowing",
    budget: "R400-R600",
    distance: "3.8 km",
    category: "Gardening",
    urgency: "normal" as const,
    clientRating: 4.6,
    image: "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=300&h=300&fit=crop",
    status: "Open",
    postedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
  },
  {
    title: "Furniture assembly",
    description: "IKEA wardrobe needs assembly",
    budget: "R200-R350",
    distance: "4.2 km",
    category: "Handyman",
    urgency: "normal" as const,
    clientRating: 4.8,
    image: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=300&h=300&fit=crop",
    status: "Open",
    postedAt: new Date(Date.now() - 6 * 60 * 60 * 1000), // 6 hours ago
  },
];

export default function TaskerHome() {
  return (
    <div className="min-h-screen pb-24">
      <TopNav userName="Thabo" />

      <main className="max-w-lg mx-auto px-4 py-6 space-y-8">
        {/* Greeting */}
        <div className="animate-fade-in">
          <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
            Welcome back, Thabo 🦁
          </h1>
          <p className="text-muted-foreground mt-1">
            Ready to earn today?
          </p>
        </div>

        {/* Tier Progress */}
        <div className="bg-gradient-to-br from-primary/10 to-accent/10 rounded-3xl p-6 border border-primary/20">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-primary" />
              <span className="font-semibold text-foreground">
                Tier Progress
              </span>
            </div>
            <Badge variant="secondary" className="rounded-full">
              Warthog 🐗
            </Badge>
          </div>

          <Progress value={85} className="h-3 mb-2" />

          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
              85% toward Meerkat Tier
            </span>
            <Button
              variant="link"
              className="text-primary p-0 h-auto font-semibold"
            >
              View Benefits
            </Button>
          </div>
        </div>

        {/* Quick Stats */}
        <section>
          <h2 className="text-lg font-bold text-foreground mb-4">
            Quick Stats
          </h2>

          <div className="grid grid-cols-2 gap-3">
            {stats.map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="bg-card rounded-2xl shadow-card border border-border/50 p-4"
                >
                  <Icon className={`w-5 h-5 mb-2 ${stat.color}`} />
                  <div className="text-2xl font-bold text-foreground">
                    {stat.value}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {stat.label}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Motivational Banner */}
        <div className="gradient-coral rounded-2xl p-5 text-white">
          <div className="text-2xl mb-2">🔥</div>
          <h3 className="font-bold text-lg mb-1">
            You're on fire!
          </h3>
          <p className="text-sm text-white/90">
            Complete 1 more task to unlock priority bidding
          </p>
        </div>

        {/* Recommended Tasks */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-foreground">
              Recommended for You
            </h2>
            <button className="text-primary text-sm font-semibold flex items-center gap-1">
              Filter
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-4">
            {recommendedTasks.map((task) => (
              <TaskCard
                key={task.title}
                {...task}
                className="animate-fade-in"
              />
            ))}
          </div>

          {/* Load More */}
          <Button
            variant="outline"
            className="w-full mt-4 rounded-full border-2"
          >
            Load More Tasks
          </Button>
        </section>

        {/* Wallet Section */}
        <section className="gradient-mint rounded-3xl p-6 text-accent-foreground">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-medium opacity-90">
                Wallet Balance
              </h3>
              <div className="text-3xl font-bold mt-1">R1,250</div>
            </div>
            <DollarSign className="w-12 h-12 opacity-50" />
          </div>

          <div className="flex gap-3">
            <Button className="flex-1 bg-white/20 hover:bg-white/30 text-accent-foreground border-0 rounded-full">
              Withdraw
            </Button>
            <Button
              variant="outline"
              className="flex-1 bg-transparent border-accent-foreground/30 text-accent-foreground hover:bg-white/10 rounded-full"
            >
              History
            </Button>
          </div>

          <div className="mt-4 pt-4 border-t border-accent-foreground/20">
            <div className="text-sm opacity-90">Earnings this Month</div>
            <div className="text-xl font-bold mt-1">R4,320</div>
          </div>
        </section>
      </main>

      <BottomNav />
    </div>
  );
}
