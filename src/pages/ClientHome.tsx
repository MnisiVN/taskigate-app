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
    <div className="min-h-screen bg-background flex flex-col w-full sm:max-w-[375px] sm:mx-auto relative">
      {/* Header with Safe Area */}
      <div className="safe-area-top bg-gradient-to-br from-secondary to-card px-3 pb-3 border-b border-border sticky top-0 z-10 backdrop-blur-sm bg-opacity-95">
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-border">
              <img src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100" alt="Profile" className="w-full h-full object-cover" />
            </div>
            <div className="flex flex-col leading-tight">
              <div className="text-base font-semibold text-foreground">Hi Ntsako 👋</div>
              <div className="text-xs text-muted-foreground">Find skilled taskers near you.</div>
            </div>
          </div>
          <button className="relative min-w-[44px] min-h-[44px] flex items-center justify-center active:scale-95 transition-transform">
            <Bell className="w-6 h-6 text-foreground" />
            <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center border-2 border-card">3</span>
          </button>
        </div>
        
        {/* Search Bar - Improved touch target */}
        <button className="w-full flex items-center gap-2.5 bg-card border border-border rounded-[20px] px-4 py-3 min-h-[48px] active:bg-muted transition-colors">
          <Search className="w-5 h-5 text-muted-foreground flex-shrink-0" />
          <span className="text-sm text-muted-foreground flex-1 text-left">Search for electricians, cleaners…</span>
          <Mic className="w-5 h-5 text-muted-foreground flex-shrink-0" />
        </button>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto overscroll-contain pb-24">
        {/* Hero Carousel */}
        <div className="px-3 pt-3 pb-4">
          <div className="flex gap-2.5 overflow-x-auto scrollbar-hide snap-x snap-mandatory -mx-3 px-3">
            {heroSlides.map((slide, idx) => (
              <button
                key={idx}
                className="min-w-[calc(100vw-64px)] sm:min-w-[300px] snap-start border border-border rounded-xl bg-secondary text-secondary-foreground p-4 flex items-center gap-3 active:scale-[0.98] transition-transform"
              >
                <div className="w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center flex-shrink-0">
                  <slide.icon className="w-5 h-5" />
                </div>
                <div className="flex flex-col gap-2 flex-1 text-left">
                  <div className="text-sm font-semibold leading-snug">{slide.title}</div>
                  <div className="inline-flex items-center gap-1 self-start px-3 py-1.5 rounded-lg border border-border bg-card text-card-foreground text-xs font-medium">
                    Learn More →
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Quick Actions - Larger touch targets */}
        <div className="px-3 pb-4 grid grid-cols-2 gap-2.5">
          {[{ icon: PlusCircle, label: "Post a Task" }, { icon: Briefcase, label: "My Tasks" }, { icon: Wallet, label: "Payments" }, { icon: Star, label: "Reviews" }].map((action) => (
            <button
              key={action.label}
              className="border border-border rounded-xl bg-card p-4 flex items-center gap-3 min-h-[68px] hover:bg-muted active:scale-[0.98] transition-all"
            >
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                <action.icon className="w-5 h-5 text-primary" />
              </div>
              <div className="text-sm font-semibold text-foreground text-left">{action.label}</div>
            </button>
          ))}
        </div>

        {/* Recommended Taskers */}
        <div className="px-3 pb-4 flex flex-col gap-3 border-t border-border pt-4">
          <h2 className="text-base font-bold text-foreground">Recommended Taskers</h2>
          <div className="flex gap-3 overflow-x-auto scrollbar-hide -mx-3 px-3">
            {recommendedTaskers.map((tasker) => (
              <button key={tasker.name} className="min-w-[160px] border border-border rounded-xl bg-card p-3 flex flex-col gap-3 active:scale-[0.98] transition-transform">
                <div className="flex flex-col items-center gap-2">
                  <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-border">
                    <img src={tasker.avatar} alt={tasker.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="text-sm font-semibold text-center text-foreground">{tasker.name}</div>
                  <div className="text-xs text-muted-foreground text-center leading-tight">{tasker.role}</div>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <div className="text-foreground font-medium">★ {tasker.rating} ({tasker.reviews})</div>
                  {tasker.verified && <div className="text-[10px] border border-success bg-success text-success-foreground px-2 py-1 rounded font-bold">✅</div>}
                </div>
                <div className="flex items-center justify-between text-xs">
                  <div className="text-muted-foreground">From</div>
                  <div className="font-bold text-foreground">{tasker.rate}</div>
                </div>
                <div className="mt-1 px-3 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold text-center">Invite</div>
              </button>
            ))}
          </div>
        </div>

        {/* Active Tasks */}
        <div className="px-3 pb-4 flex flex-col gap-3 border-t border-border pt-4">
          <h2 className="text-base font-bold text-foreground">Your Active Tasks</h2>
          <div className="flex gap-3 overflow-x-auto scrollbar-hide -mx-3 px-3">
            {activeTasks.map((task) => (
              <button key={task.jobNumber} className="min-w-[240px] border border-border rounded-xl bg-card p-3 flex flex-col gap-2.5 active:scale-[0.98] transition-transform text-left">
                <div className="w-full h-24 rounded-lg overflow-hidden border border-border">
                  <img src={task.image} alt={task.title} className="w-full h-full object-cover" />
                </div>
                <div className="text-sm font-semibold text-foreground">{task.title}</div>
                <div className="flex gap-1.5 flex-wrap">
                  <div className={`text-[10px] font-bold border border-border px-2 py-1 rounded ${task.status === "In Progress" ? "bg-secondary text-secondary-foreground" : "bg-warning text-warning-foreground"}`}>{task.status}</div>
                  {task.funded && <div className="text-[10px] font-bold border border-border px-2 py-1 rounded text-muted-foreground bg-muted">Funded ✅</div>}
                  {task.escrow && <div className="text-[10px] font-bold border border-border px-2 py-1 rounded text-muted-foreground bg-muted">Escrow 💸</div>}
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-xs text-muted-foreground flex-1">{task.price} • {task.due}</div>
                  <div className="w-6 h-6 rounded-full overflow-hidden border border-border">
                    <img src={task.taskerAvatar} alt="Tasker" className="w-full h-full object-cover" />
                  </div>
                </div>
                <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                  <div className="h-full bg-primary rounded-full transition-all duration-500" style={{ width: `${task.progress}%` }} />
                </div>
                <div className="flex items-center justify-between mt-1">
                  <div className="text-xs font-bold text-primary">View Task →</div>
                  <div className="text-[10px] font-bold border border-border px-2 py-1 rounded text-muted-foreground bg-muted">#{task.jobNumber}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Categories */}
        <div className="px-3 pb-3 border-t border-border pt-4">
          <h2 className="text-base font-bold text-foreground mb-3">Browse Categories</h2>
        </div>
        <div className="px-3 pb-4 grid grid-cols-3 gap-2.5">
          {categories.map((cat) => (
            <button
              key={cat.label}
              className="border border-border rounded-xl bg-card p-3 flex flex-col items-center gap-2 min-h-[88px] hover:bg-muted active:scale-[0.98] transition-all"
            >
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <cat.icon className="w-5 h-5 text-primary" />
              </div>
              <div className="text-xs font-semibold text-center text-foreground leading-tight">{cat.label}</div>
            </button>
          ))}
        </div>

        {/* Promos */}
        <div className="px-3 pb-4 flex flex-col gap-2.5 border-t border-border pt-4">
          {promos.map((promo, idx) => (
            <button
              key={idx}
              className="border border-border rounded-xl bg-secondary text-secondary-foreground p-3.5 flex items-center gap-3 min-h-[56px] hover:bg-secondary/80 active:scale-[0.98] transition-all"
            >
              <div className="w-9 h-9 rounded-full bg-card border border-border flex items-center justify-center flex-shrink-0">
                <promo.icon className="w-4 h-4" />
              </div>
              <div className="text-sm font-semibold flex-1 text-left leading-snug">{promo.text}</div>
              <ChevronRight className="w-5 h-5 flex-shrink-0" />
            </button>
          ))}
        </div>
      </div>

      {/* Bottom Nav - Fixed with safe area */}
      <div className="fixed bottom-0 left-0 right-0 w-full sm:max-w-[375px] sm:mx-auto h-16 safe-area-bottom border-t border-border bg-sidebar/95 backdrop-blur-sm flex items-center justify-around z-20">
        {[{ icon: Home, label: "Home", active: true }, { icon: Search, label: "Explore", active: false }, { icon: Briefcase, label: "Tasks", active: false }, { icon: MessageSquare, label: "Messages", active: false }, { icon: User, label: "Profile", active: false }].map((item) => (
          <button
            key={item.label}
            className={`flex flex-col items-center gap-1 min-w-[56px] min-h-[48px] justify-center active:scale-95 transition-transform ${item.active ? "text-sidebar-primary-foreground" : "text-sidebar-foreground"}`}
          >
            <item.icon className="w-6 h-6" />
            <div className="text-[10px] font-semibold">{item.label}</div>
          </button>
        ))}
      </div>

      {/* Floating Action Button */}
      <button className="fixed right-4 bottom-[88px] rounded-full bg-primary text-primary-foreground px-4 py-3.5 border-2 border-primary/20 flex items-center gap-2 shadow-lg hover:shadow-xl active:scale-95 transition-all z-30">
        <Plus className="w-5 h-5" />
        <div className="text-sm font-bold">Quick Post</div>
      </button>
    </div>
  );
};

export default ClientHome;
