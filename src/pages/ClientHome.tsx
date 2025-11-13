import { Bell, Search, Mic, PlusCircle, Briefcase, Wallet, Star, Timer, ShieldCheck, Gift, Stars, Wrench, Car, Sparkles, Package, Laptop, Leaf, Shield, IdCard, ChevronRight, Home, MessageSquare, User, Plus } from "lucide-react";

const ClientHome = () => {
  const recommendedTaskers = [
    { name: "Sipho M.", role: "Handyman • Plumbing", avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200", rating: 4.9, reviews: 124, rate: "R250/hr", verified: true },
    { name: "Lerato K.", role: "Cleaner • Deep Clean", avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200", rating: 4.8, reviews: 98, rate: "R180/hr", verified: true },
    { name: "Thabo N.", role: "Electrician • Repairs", avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200", rating: 5.0, reviews: 42, rate: "R300/hr", verified: true },
  ];

  const activeTasks = [
    { title: "Fix kitchen tap", image: "https://images.unsplash.com/photo-1662405964427-0e5e4c483a7c?w=400", status: "In Progress", funded: true, price: "R350", due: "Due tomorrow", progress: 60, taskerAvatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100", jobNumber: "TG-1021" },
    { title: "Bedroom paint touch-up", image: "https://images.unsplash.com/photo-1592936527885-6a53612c582b?w=400", status: "Awaiting Review", funded: false, escrow: true, price: "R950", due: "Due today", progress: 90, taskerAvatar: "https://images.unsplash.com/photo-1463453091185-61582044d556?w=100", jobNumber: "TG-0978" },
  ];

  const categories = [
    { icon: Wrench, label: "Home Maintenance" }, { icon: Car, label: "Car Care" }, { icon: Sparkles, label: "Beauty & Wellness" },
    { icon: Package, label: "Delivery & Moving" }, { icon: Laptop, label: "Tech Support" }, { icon: Leaf, label: "Garden & Outdoor" },
  ];

  const heroSlides = [
    { icon: Timer, title: "Need a hand today? Post your task in 2 minutes 🕒" },
    { icon: ShieldCheck, title: "Verified Taskers 🔒 • Safe Payments via TradeSafe Escrow" },
    { icon: Gift, title: "Refer a Friend 🎁 — Earn R50 instantly!" },
    { icon: Stars, title: "Top-Rated Pros Near You ⭐" },
  ];

  const promos = [
    { icon: Shield, text: "Protected by TradeSafe Escrow — Safe. Simple. Secure." },
    { icon: IdCard, text: "KYC Verified? Enjoy faster payments & priority taskers." },
    { icon: Gift, text: "Refer friends. Earn R50 credits instantly!" },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col max-w-[375px] mx-auto">
      <div className="bg-gradient-to-br from-secondary to-card p-3 border-b border-border">
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full overflow-hidden border border-border">
              <img src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100" alt="Profile" className="w-full h-full object-cover" />
            </div>
            <div className="flex flex-col leading-tight">
              <div className="text-[15px] font-semibold text-foreground">Hi Ntsako 👋</div>
              <div className="text-xs text-muted-foreground">Find skilled taskers near you.</div>
            </div>
          </div>
          <button className="relative">
            <Bell className="w-5 h-5 text-foreground" />
            <span className="absolute -top-1 -right-0.5 min-w-[14px] h-3.5 px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-semibold flex items-center justify-center border border-card">3</span>
          </button>
        </div>
        <div className="flex items-center gap-2 bg-card border border-border rounded-[18px] px-3 py-2.5">
          <Search className="w-[18px] h-[18px] text-muted-foreground flex-shrink-0" />
          <span className="text-[13px] text-muted-foreground flex-1">Search for electricians, cleaners, or more…</span>
          <Mic className="w-[18px] h-[18px] text-muted-foreground flex-shrink-0" />
        </div>
      </div>

      <div className="flex-1 overflow-auto pb-20">
        <div className="px-3 pt-2 pb-3">
          <div className="flex gap-2 overflow-x-auto scrollbar-hide snap-x snap-mandatory">
            {heroSlides.map((slide, idx) => (
              <div key={idx} className="min-w-[300px] snap-start border border-border rounded-lg bg-secondary text-secondary-foreground p-3 flex items-center gap-2.5">
                <slide.icon className="w-5 h-5 flex-shrink-0" />
                <div className="flex flex-col gap-1.5 flex-1">
                  <div className="text-sm font-semibold leading-tight">{slide.title}</div>
                  <div className="self-start px-2.5 py-1.5 rounded-lg border border-border bg-card text-card-foreground text-xs font-medium">Learn More →</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="px-3 pb-3 grid grid-cols-2 gap-2">
          {[{ icon: PlusCircle, label: "Post a Task" }, { icon: Briefcase, label: "My Tasks" }, { icon: Wallet, label: "Payments (Escrow)" }, { icon: Star, label: "My Reviews" }].map((action) => (
            <button key={action.label} className="border border-border rounded-lg bg-card p-3 flex items-center gap-2.5 hover:bg-muted transition-colors">
              <action.icon className="w-5 h-5 text-foreground flex-shrink-0" />
              <div className="text-[13px] font-semibold text-foreground text-left">{action.label}</div>
            </button>
          ))}
        </div>

        <div className="px-3 pb-3 flex flex-col gap-2 border-t border-border pt-3">
          <h2 className="text-[15px] font-semibold text-foreground">Recommended Taskers for You</h2>
          <div className="flex gap-2 overflow-x-auto scrollbar-hide">
            {recommendedTaskers.map((tasker) => (
              <div key={tasker.name} className="min-w-[156px] border border-border rounded-lg bg-card p-2.5 flex flex-col gap-2">
                <div className="flex flex-col items-center gap-2">
                  <div className="w-16 h-16 rounded-full overflow-hidden border border-border">
                    <img src={tasker.avatar} alt={tasker.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="text-[13px] font-semibold text-center text-foreground">{tasker.name}</div>
                  <div className="text-xs text-muted-foreground text-center">{tasker.role}</div>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <div className="text-foreground">★ {tasker.rating} ({tasker.reviews})</div>
                  {tasker.verified && <div className="text-[11px] border border-success bg-success text-success-foreground px-1.5 py-0.5 rounded-md font-semibold">✅ Verified</div>}
                </div>
                <div className="flex items-center justify-between text-xs">
                  <div className="text-muted-foreground">From</div>
                  <div className="font-bold text-foreground">{tasker.rate}</div>
                </div>
                <button className="mt-1 px-2.5 py-2 rounded-lg border border-primary bg-primary text-primary-foreground text-[13px] font-medium text-center hover:bg-primary/90 transition-colors">Invite to Task</button>
              </div>
            ))}
          </div>
        </div>

        <div className="px-3 pb-3 flex flex-col gap-2 border-t border-border pt-3">
          <h2 className="text-[15px] font-semibold text-foreground">Your Active Tasks</h2>
          <div className="flex gap-2 overflow-x-auto scrollbar-hide">
            {activeTasks.map((task) => (
              <div key={task.jobNumber} className="min-w-[220px] border border-border rounded-lg bg-card p-2 flex flex-col gap-2">
                <div className="w-full h-[88px] rounded-md overflow-hidden border border-border">
                  <img src={task.image} alt={task.title} className="w-full h-full object-cover" />
                </div>
                <div className="text-[13px] font-semibold text-foreground">{task.title}</div>
                <div className="flex gap-1.5 flex-wrap">
                  <div className={`text-[11px] font-semibold border border-border px-1.5 py-0.5 rounded-md ${task.status === "In Progress" ? "bg-secondary text-secondary-foreground" : "bg-warning text-warning-foreground"}`}>{task.status}</div>
                  {task.funded && <div className="text-[11px] font-semibold border border-border px-1.5 py-0.5 rounded-md text-muted-foreground">Funded ✅</div>}
                  {task.escrow && <div className="text-[11px] font-semibold border border-border px-1.5 py-0.5 rounded-md text-muted-foreground">Escrow: Release 💸</div>}
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-xs text-muted-foreground flex-1">{task.price} • {task.due}</div>
                  <div className="w-[22px] h-[22px] rounded-full overflow-hidden border border-border">
                    <img src={task.taskerAvatar} alt="Tasker" className="w-full h-full object-cover" />
                  </div>
                </div>
                <div className="h-1 bg-input rounded-full overflow-hidden border border-border">
                  <div className="h-full bg-primary" style={{ width: `${task.progress}%` }} />
                </div>
                <div className="flex items-center justify-between mt-1">
                  <div className="text-xs font-semibold text-primary">View Task →</div>
                  <div className="text-[11px] font-semibold border border-border px-1.5 py-0.5 rounded-md text-muted-foreground">Job #{task.jobNumber}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="px-3 pb-2 border-t border-border pt-3">
          <h2 className="text-[15px] font-semibold text-foreground mb-2">Browse Categories</h2>
        </div>
        <div className="px-3 pb-3 grid grid-cols-3 gap-2">
          {categories.map((cat) => (
            <button key={cat.label} className="border border-border rounded-lg bg-card p-2.5 flex flex-col items-center gap-1.5 hover:bg-muted transition-colors">
              <cat.icon className="w-5 h-5 text-foreground" />
              <div className="text-xs font-semibold text-center text-foreground leading-tight">{cat.label}</div>
            </button>
          ))}
        </div>

        <div className="px-3 pb-3 flex flex-col gap-2 border-t border-border pt-3">
          {promos.map((promo, idx) => (
            <button key={idx} className="border border-border rounded-lg bg-secondary text-secondary-foreground p-2.5 flex items-center gap-2 hover:bg-secondary/80 transition-colors">
              <promo.icon className="w-[18px] h-[18px] flex-shrink-0" />
              <div className="text-[13px] font-semibold flex-1 text-left">{promo.text}</div>
              <ChevronRight className="w-[18px] h-[18px] flex-shrink-0" />
            </button>
          ))}
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 max-w-[375px] mx-auto h-16 border-t border-border bg-sidebar flex items-center justify-around px-0 py-1.5">
        {[{ icon: Home, label: "Home", active: true }, { icon: Search, label: "Explore", active: false }, { icon: Briefcase, label: "My Tasks", active: false }, { icon: MessageSquare, label: "Messages", active: false }, { icon: User, label: "Profile", active: false }].map((item) => (
          <button key={item.label} className={`flex flex-col items-center gap-1 ${item.active ? "text-sidebar-primary-foreground" : "text-sidebar-foreground"}`}>
            <item.icon className="w-[22px] h-[22px]" />
            <div className="text-[11px] font-medium">{item.label}</div>
          </button>
        ))}
      </div>

      <button className="fixed right-4 bottom-20 rounded-full bg-primary text-primary-foreground px-3.5 py-3 border border-primary flex items-center gap-2 shadow-elevated hover:bg-primary/90 transition-colors">
        <Plus className="w-5 h-5" />
        <div className="text-[13px] font-semibold">Quick Post</div>
      </button>
    </div>
  );
};

export default ClientHome;
