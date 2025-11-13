import { BottomNav } from "@/components/BottomNav";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Bell, Search, Mic, Timer, ShieldCheck, Gift, Stars, PlusCircle, Briefcase, Wallet, Star, Wrench, Car, Sparkles, Package, Laptop, Leaf, Shield, IdCard, ChevronRight, Plus } from "lucide-react";

const heroSlides = [
  { icon: Timer, title: "Need a hand today? Post your task in 2 minutes 🕒" },
  { icon: ShieldCheck, title: "Verified Taskers 🔒 • Safe Payments via TradeSafe Escrow" },
  { icon: Gift, title: "Refer a Friend 🎁 — Earn R50 instantly!" },
  { icon: Stars, title: "Top-Rated Pros Near You ⭐" },
];

const quickActions = [
  { icon: PlusCircle, label: "Post a Task" },
  { icon: Briefcase, label: "My Tasks" },
  { icon: Wallet, label: "Payments (Escrow)" },
  { icon: Star, label: "My Reviews" },
];

const taskers = [
  { name: "Sipho M.", role: "Handyman • Plumbing", rating: "4.9", reviews: "124", rate: "R250/hr", avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop" },
  { name: "Lerato K.", role: "Cleaner • Deep Clean", rating: "4.8", reviews: "98", rate: "R180/hr", avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&h=200&fit=crop" },
  { name: "Thabo N.", role: "Electrician • Repairs", rating: "5.0", reviews: "42", rate: "R300/hr", avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&h=200&fit=crop" },
];

const activeTasks = [
  {
    title: "Fix kitchen tap",
    status: "In Progress",
    amount: "R350",
    due: "Due tomorrow",
    progress: 60,
    jobId: "#TG-1021",
    image: "https://images.unsplash.com/photo-1662405964427-0e5e4c483a7c?w=300&h=200&fit=crop",
    workerAvatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop",
  },
  {
    title: "Bedroom paint touch-up",
    status: "Awaiting Review",
    amount: "R950",
    due: "Due today",
    progress: 90,
    jobId: "#TG-0978",
    image: "https://images.unsplash.com/photo-1592936527885-6a53612c582b?w=300&h=200&fit=crop",
    workerAvatar: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=100&h=100&fit=crop",
  },
];

const categories = [
  { icon: Wrench, label: "Home Maintenance" },
  { icon: Car, label: "Car Care" },
  { icon: Sparkles, label: "Beauty & Wellness" },
  { icon: Package, label: "Delivery & Moving" },
  { icon: Laptop, label: "Tech Support" },
  { icon: Leaf, label: "Garden & Outdoor" },
];

const promos = [
  { icon: Shield, text: "Protected by TradeSafe Escrow — Safe. Simple. Secure." },
  { icon: IdCard, text: "KYC Verified? Enjoy faster payments & priority taskers." },
  { icon: Gift, text: "Refer friends. Earn R50 credits instantly!" },
];

export default function Explore() {
  return (
    <div className="min-h-screen pb-20 relative">
      {/* Gradient Header */}
      <div className="bg-gradient-to-br from-secondary via-success/30 to-success px-4 py-3 rounded-b-xl border-b border-border">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <Avatar className="w-9 h-9 border border-border">
              <AvatarImage src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&h=100&fit=crop" />
            </Avatar>
            <div>
              <div className="text-[15px] font-semibold text-primary-foreground">Hi Ntsako 👋</div>
              <div className="text-xs text-primary-foreground/90">Find skilled taskers near you.</div>
            </div>
          </div>
          <div className="relative">
            <Bell className="w-[22px] h-[22px] text-primary-foreground" />
            <div className="absolute -top-1 -right-1 min-w-[14px] h-[14px] px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-semibold flex items-center justify-center border border-border">
              3
            </div>
          </div>
        </div>
        
        {/* Search Bar */}
        <div className="flex items-center gap-2 bg-card border border-border rounded-full px-3 py-2.5">
          <Search className="w-[18px] h-[18px] text-muted-foreground" />
          <span className="text-[13px] text-muted-foreground flex-1">Search for electricians, cleaners, or more…</span>
          <Mic className="w-[18px] h-[18px] text-muted-foreground" />
        </div>
      </div>

      <main className="max-w-lg mx-auto">
        {/* Hero Carousel */}
        <div className="px-3 py-2.5">
          <div className="flex gap-2.5 overflow-x-auto scrollbar-hide snap-x snap-mandatory pb-1">
            {heroSlides.map((slide, idx) => {
              const Icon = slide.icon;
              return (
                <button
                  key={idx}
                  className="min-w-[300px] snap-start border border-border rounded-lg bg-gradient-to-br from-secondary to-muted p-3 flex items-center gap-2.5 active:scale-[0.98] transition-transform"
                >
                  <Icon className="w-5 h-5 text-secondary-foreground flex-shrink-0" />
                  <div className="flex flex-col gap-1.5 flex-1 text-left">
                    <div className="text-[14px] font-semibold text-foreground leading-tight">{slide.title}</div>
                    <div className="self-start px-2.5 py-1.5 rounded-full border border-border bg-card text-card-foreground text-xs font-medium">
                      Learn More →
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="border-t-0 pt-0 px-3 pb-0 flex flex-col gap-2.5">
          <h2 className="text-[15px] font-semibold">Quick Actions</h2>
        </div>
        <div className="px-3 pb-3">
          <div className="grid grid-cols-2 gap-2">
            {quickActions.map((action, idx) => {
              const Icon = action.icon;
              const gradients = ["from-secondary", "from-success", "from-accent", "from-warning"];
              return (
                <button
                  key={idx}
                  className={`border border-border rounded-lg bg-gradient-to-br ${gradients[idx]} to-card p-3 flex items-center gap-2.5 active:scale-[0.98] transition-transform`}
                >
                  <Icon className="w-5 h-5 text-foreground" />
                  <div className="text-[13px] font-semibold text-foreground">{action.label}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Recommended Taskers */}
        <div className="border-t border-border px-3 py-3">
          <h2 className="text-[15px] font-semibold mb-2">Recommended Taskers for You</h2>
          <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
            {taskers.map((tasker, idx) => (
              <div key={idx} className="min-w-[164px] border border-border rounded-lg bg-card p-2.5 flex flex-col gap-2">
                <div className="flex flex-col items-center gap-2">
                  <Avatar className="w-[68px] h-[68px] border border-border">
                    <AvatarImage src={tasker.avatar} />
                  </Avatar>
                  <div className="text-[13px] font-semibold text-center">{tasker.name}</div>
                  <div className="text-xs text-muted-foreground text-center">{tasker.role}</div>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <div>★ {tasker.rating} ({tasker.reviews})</div>
                  <Badge className="text-[11px] px-1.5 py-0.5 bg-success text-success-foreground">✅ Verified</Badge>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">From</span>
                  <strong>{tasker.rate}</strong>
                </div>
                <button className="mt-0.5 px-2.5 py-2 rounded-full border border-primary bg-primary text-primary-foreground text-[13px] font-medium text-center active:scale-[0.98] transition-transform">
                  Invite to Task
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Active Tasks */}
        <div className="border-t border-border px-3 py-3">
          <h2 className="text-[15px] font-semibold mb-2">Your Active Tasks</h2>
          <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
            {activeTasks.map((task, idx) => (
              <div key={idx} className="min-w-[228px] border border-border rounded-lg bg-card p-2 flex flex-col gap-2">
                <div className="w-full h-[92px] rounded-md overflow-hidden border border-border">
                  <img src={task.image} alt={task.title} className="w-full h-full object-cover" />
                </div>
                <div className="text-[13px] font-semibold">{task.title}</div>
                <div className="flex gap-1.5 flex-wrap">
                  <Badge className={`text-[11px] px-1.5 py-0.5 ${idx === 0 ? 'bg-secondary text-secondary-foreground' : 'bg-warning text-warning-foreground'}`}>
                    {task.status}
                  </Badge>
                  <Badge variant="outline" className="text-[11px] px-1.5 py-0.5">
                    {idx === 0 ? 'Funded ✅' : 'Escrow: Release 💸'}
                  </Badge>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground flex-1">{task.amount} • {task.due}</span>
                  <Avatar className="w-[22px] h-[22px] border border-border">
                    <AvatarImage src={task.workerAvatar} />
                  </Avatar>
                </div>
                <div className="h-1 bg-input rounded-full overflow-hidden border border-border">
                  <div className="h-full bg-primary" style={{ width: `${task.progress}%` }} />
                </div>
                <div className="flex items-center justify-between mt-1">
                  <div className="text-xs font-semibold text-primary">View Task →</div>
                  <Badge variant="outline" className="text-[11px] px-1.5 py-0.5">{task.jobId}</Badge>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Categories */}
        <div className="px-3 pt-3 pb-2">
          <h2 className="text-[15px] font-semibold mb-0">Browse Categories</h2>
        </div>
        <div className="px-3 grid grid-cols-3 gap-2 pb-3">
          {categories.map((cat, idx) => {
            const Icon = cat.icon;
            const gradients = ["from-secondary", "from-success", "from-accent", "from-warning", "from-primary", "from-success"];
            return (
              <button
                key={idx}
                className={`border border-border rounded-lg bg-gradient-to-br ${gradients[idx]} to-card p-2.5 flex flex-col items-center gap-1.5 active:scale-[0.98] transition-transform`}
              >
                <Icon className="w-5 h-5 text-foreground" />
                <div className="text-xs font-semibold text-center">{cat.label}</div>
              </button>
            );
          })}
        </div>

        {/* Promos */}
        <div className="border-t border-border px-3 py-3 flex flex-col gap-2">
          {promos.map((promo, idx) => {
            const Icon = promo.icon;
            return (
              <button
                key={idx}
                className="border border-border rounded-lg bg-gradient-to-br from-secondary to-muted text-secondary-foreground p-2.5 flex items-center gap-2 active:scale-[0.98] transition-transform"
              >
                <Icon className="w-[18px] h-[18px] flex-shrink-0" />
                <div className="text-[13px] font-semibold flex-1 text-left">{promo.text}</div>
                <ChevronRight className="w-[18px] h-[18px] flex-shrink-0" />
              </button>
            );
          })}
        </div>

        <div className="h-20"></div>
      </main>

      {/* Floating Action Button */}
      <button className="fixed right-4 bottom-24 rounded-full border border-border bg-gradient-to-br from-secondary to-success text-primary-foreground px-3 py-2.5 flex items-center gap-2 shadow-lg active:scale-95 transition-transform z-40">
        <Plus className="w-5 h-5" />
        <span className="text-[13px] font-semibold">Quick Post</span>
      </button>

      <BottomNav />
    </div>
  );
}
