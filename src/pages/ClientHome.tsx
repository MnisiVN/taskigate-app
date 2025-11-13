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
    { icon: Wrench, label: "Home Maintenance", gradient: "from-secondary to-card" },
    { icon: Car, label: "Car Care", gradient: "from-secondary to-card" },
    { icon: Sparkles, label: "Beauty & Wellness", gradient: "from-secondary to-card" },
    { icon: Package, label: "Delivery & Moving", gradient: "from-secondary to-card" },
    { icon: Laptop, label: "Tech Support", gradient: "from-secondary to-card" },
    { icon: Leaf, label: "Garden & Outdoor", gradient: "from-secondary to-card" },
  ];

  const quickActions = [
    { icon: PlusCircle, label: "Post a Task", color: "text-primary", bgColor: "bg-primary/5" },
    { icon: Briefcase, label: "My Tasks", color: "text-primary", bgColor: "bg-primary/5" },
    { icon: Wallet, label: "Payments", color: "text-primary", bgColor: "bg-primary/5" },
    { icon: Star, label: "My Reviews", color: "text-primary", bgColor: "bg-primary/5" },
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
    <div className="min-h-screen bg-background flex flex-col w-full sm:max-w-[375px] sm:mx-auto pb-20">
      {/* Header with gradient */}
      <div className="bg-gradient-to-br from-secondary to-success px-3 pb-2.5 rounded-b-xl border-b border-border">
        <div className="flex items-center justify-between mb-2.5 pt-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full overflow-hidden border border-border">
              <img src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100" alt="Profile" className="w-full h-full object-cover" />
            </div>
            <div className="flex flex-col leading-tight">
              <div className="text-[15px] font-semibold text-primary-foreground">Hi Ntsako 👋</div>
              <div className="text-xs text-primary-foreground/90">Find skilled taskers near you.</div>
            </div>
          </div>
          <button className="relative min-w-[44px] min-h-[44px] flex items-center justify-center active:scale-95 transition-transform">
            <Bell className="w-[22px] h-[22px] text-primary-foreground" />
            <span className="absolute top-1 right-1 min-w-[14px] h-[14px] px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center border border-border">3</span>
          </button>
        </div>
        
        {/* Search Bar - Pill shaped */}
        <button className="w-full flex items-center gap-2 bg-card border border-border rounded-full px-3 py-2.5 min-h-[44px] active:bg-muted transition-colors">
          <Search className="w-[18px] h-[18px] text-muted-foreground flex-shrink-0" />
          <span className="text-[13px] text-muted-foreground flex-1 text-left">Search for electricians, cleaners, or more…</span>
          <Mic className="w-[18px] h-[18px] text-muted-foreground flex-shrink-0" />
        </button>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto overscroll-contain pb-28">
        {/* Hero Carousel with gradients */}
        <div className="px-3 pt-2.5 pb-3">
          <div className="flex gap-2.5 overflow-x-auto scrollbar-hide snap-x snap-mandatory">
            {heroSlides.map((slide, idx) => (
              <button
                key={idx}
                className="min-w-[300px] snap-start border border-border rounded-lg bg-gradient-to-br from-secondary to-muted p-4 active:scale-[0.98] transition-transform min-h-[110px] relative"
              >
                <div className="flex items-start gap-2.5 pr-24">
                  <div className="w-6 h-6 flex items-center justify-center flex-shrink-0">
                    <slide.icon className="w-5 h-5 text-secondary-foreground" />
                  </div>
                  <div className="flex-1 text-left">
                    <div className="text-sm font-semibold leading-snug text-foreground">{slide.title}</div>
                  </div>
                </div>
                <div className="absolute bottom-4 right-4">
                  <div className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-border bg-card text-card-foreground text-xs font-medium">
                    Learn More →
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Quick Actions with color accents */}
        <div className="px-3 pb-3">
          <h2 className="text-[15px] font-semibold text-foreground mb-2.5">Quick Actions</h2>
          <div className="grid grid-cols-2 gap-2">
            {quickActions.map((action) => (
              <button
                key={action.label}
                className={`border-2 border-border rounded-lg bg-card ${action.bgColor} p-3 flex items-center gap-2.5 min-h-[60px] hover:scale-[0.98] active:scale-95 transition-all shadow-sm hover:shadow-md`}
              >
                <div className="w-6 h-6 flex items-center justify-center flex-shrink-0">
                  <action.icon className={`w-5 h-5 ${action.color}`} />
                </div>
                <div className="text-[13px] font-bold text-foreground text-left">{action.label}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Recommended Taskers */}
        <div className="px-3 pb-3 flex flex-col gap-2 border-t border-border pt-3">
          <h2 className="text-[15px] font-bold text-foreground">Recommended Taskers for You</h2>
          <div className="flex gap-2 overflow-x-auto scrollbar-hide">
            {recommendedTaskers.map((tasker) => (
              <button key={tasker.name} className="min-w-[164px] border border-border rounded-lg bg-card p-2.5 flex flex-col gap-2 active:scale-[0.98] transition-transform">
                <div className="flex flex-col items-center gap-2">
                  <div className="w-[68px] h-[68px] rounded-full overflow-hidden border border-border">
                    <img src={tasker.avatar} alt={tasker.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="text-[13px] font-semibold text-center text-foreground">{tasker.name}</div>
                  <div className="text-xs text-muted-foreground text-center leading-tight">{tasker.role}</div>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <div className="text-foreground">★ {tasker.rating} ({tasker.reviews})</div>
                  {tasker.verified && <div className="text-[11px] border border-success bg-success text-success-foreground px-1.5 py-0.5 rounded font-semibold">✅ Verified</div>}
                </div>
                <div className="flex items-center justify-between text-xs">
                  <div className="text-muted-foreground text-xs">From</div>
                  <div className="font-bold text-foreground">{tasker.rate}</div>
                </div>
                <div className="mt-0.5 px-2.5 py-2 rounded-full bg-primary text-primary-foreground text-[13px] font-medium text-center">Invite to Task</div>
              </button>
            ))}
          </div>
        </div>

        {/* Active Tasks */}
        <div className="px-3 pb-3 flex flex-col gap-2 border-t border-border pt-3">
          <h2 className="text-[15px] font-bold text-foreground">Your Active Tasks</h2>
          <div className="flex gap-2 overflow-x-auto scrollbar-hide">
            {activeTasks.map((task) => (
              <button key={task.jobNumber} className="min-w-[228px] border border-border rounded-lg bg-card p-2 flex flex-col gap-2 active:scale-[0.98] transition-transform text-left">
                <div className="w-full h-[92px] rounded-md overflow-hidden border border-border">
                  <img src={task.image} alt={task.title} className="w-full h-full object-cover" />
                </div>
                <div className="text-[13px] font-semibold text-foreground">{task.title}</div>
                <div className="flex gap-1.5 flex-wrap">
                  <div className={`text-[11px] font-semibold border border-border px-1.5 py-0.5 rounded-full ${task.status === "In Progress" ? "bg-secondary text-secondary-foreground" : "bg-warning text-warning-foreground"}`}>{task.status}</div>
                  {task.funded && <div className="text-[11px] font-semibold border border-border px-1.5 py-0.5 rounded-full text-muted-foreground bg-input">Funded ✅</div>}
                  {task.escrow && <div className="text-[11px] font-semibold border border-border px-1.5 py-0.5 rounded-full text-muted-foreground bg-input">Escrow: Release 💸</div>}
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-xs text-muted-foreground flex-1">{task.price} • {task.due}</div>
                  <div className="w-[22px] h-[22px] rounded-full overflow-hidden border border-border">
                    <img src={task.taskerAvatar} alt="Tasker" className="w-full h-full object-cover" />
                  </div>
                </div>
                <div className="h-1 bg-input rounded-full overflow-hidden border border-border">
                  <div className="h-full bg-primary rounded-full transition-all duration-500" style={{ width: `${task.progress}%` }} />
                </div>
                <div className="flex items-center justify-between mt-1">
                  <div className="text-xs font-semibold text-primary">View Task →</div>
                  <div className="text-[11px] font-semibold border border-border px-1.5 py-0.5 rounded-full text-muted-foreground bg-input">#{task.jobNumber}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Categories with gradients */}
        <div className="px-3 pb-2 border-t border-border pt-3">
          <h2 className="text-[15px] font-bold text-foreground mb-2">Browse Categories</h2>
        </div>
        <div className="px-3 pb-3 grid grid-cols-3 gap-2">
          {categories.map((cat) => (
            <button
              key={cat.label}
              className={`border border-border rounded-lg bg-gradient-to-br ${cat.gradient} p-2.5 flex flex-col items-center gap-1.5 min-h-[76px] active:scale-[0.98] transition-all`}
            >
              <div className="w-6 h-6 flex items-center justify-center">
                <cat.icon className="w-5 h-5 text-foreground" />
              </div>
              <div className="text-xs font-semibold text-center text-foreground leading-tight">{cat.label}</div>
            </button>
          ))}
        </div>

        {/* Promos with gradients */}
        <div className="px-3 pb-3 flex flex-col gap-2 border-t border-border pt-3">
          {promos.map((promo, idx) => (
            <button
              key={idx}
              className="border border-border rounded-lg bg-gradient-to-br from-secondary to-muted text-secondary-foreground p-2.5 flex items-center gap-2 min-h-[52px] active:scale-[0.98] transition-all"
            >
              <div className="w-[18px] h-[18px] flex items-center justify-center flex-shrink-0">
                <promo.icon className="w-[18px] h-[18px]" />
              </div>
              <div className="text-[13px] font-semibold flex-1 text-left leading-snug">{promo.text}</div>
              <ChevronRight className="w-[18px] h-[18px] flex-shrink-0" />
            </button>
          ))}
        </div>
      </div>

      {/* Bottom Nav with active indicator */}
      <div className="fixed bottom-0 left-0 right-0 w-full sm:max-w-[375px] sm:mx-auto h-20 border-t border-border bg-sidebar/95 backdrop-blur-sm flex items-center justify-around z-50 relative">
        {[
          { icon: Home, label: "Home", active: true, offset: "left-[32px]" },
          { icon: Search, label: "Explore", active: false },
          { icon: Briefcase, label: "My Tasks", active: false },
          { icon: MessageSquare, label: "Messages", active: false },
          { icon: User, label: "Profile", active: false }
        ].map((item) => (
          <button
            key={item.label}
            className={`flex flex-col items-center gap-1 min-w-[56px] min-h-[48px] justify-center active:scale-95 transition-transform ${item.active ? "text-sidebar-primary-foreground" : "text-sidebar-foreground"}`}
          >
            <item.icon className="w-[22px] h-[22px]" />
            <div className="text-[11px] font-medium">{item.label}</div>
          </button>
        ))}
        {/* Active indicator */}
        <div className="absolute bottom-2 left-[32px] w-14 h-0.5 rounded-full bg-gradient-to-r from-secondary to-success" />
      </div>

      {/* Floating Action Button with gradient */}
      <button className="fixed right-4 bottom-[96px] rounded-full bg-gradient-to-br from-secondary to-success border border-border px-3 py-2.5 flex items-center gap-2 shadow-lg hover:shadow-xl active:scale-95 transition-all z-30">
        <Plus className="w-5 h-5 text-primary-foreground" />
        <div className="text-[13px] font-semibold text-primary-foreground">Quick Post</div>
      </button>
    </div>
  );
};

export default ClientHome;
