import { Bell, Search, Mic, DollarSign, Briefcase, TrendingUp, Star, Timer, Award, Target, Zap, CheckCircle, Plus, MapPin, Clock, ChevronRight } from "lucide-react";
import { BottomNav } from "@/components/BottomNav";

const TaskerHome = () => {
  const stats = [
    { label: "Today's Earnings", value: "R850", icon: DollarSign, color: "text-primary", bgColor: "bg-primary/5" },
    { label: "Active Jobs", value: "3", icon: Briefcase, color: "text-primary", bgColor: "bg-primary/5" },
    { label: "Completed", value: "24", icon: CheckCircle, color: "text-primary", bgColor: "bg-primary/5" },
    { label: "Rating", value: "4.8★", icon: Star, color: "text-primary", bgColor: "bg-primary/5" },
  ];

  const availableTasks = [
    { title: "Fix kitchen tap", location: "Sandton", budget: "R230-R400", distance: "2.4 km", urgency: "Urgent", image: "https://images.unsplash.com/photo-1662405964427-0e5e4c483a7c?w=400", clientRating: 4.7, postedTime: "1h ago" },
    { title: "Install ceiling fan", location: "Rosebank", budget: "R350-R500", distance: "5.1 km", urgency: "Normal", image: "https://images.unsplash.com/photo-1604351324948-915a787e0c8e?w=400", clientRating: 4.9, postedTime: "4h ago" },
    { title: "Garden cleanup", location: "Sandton", budget: "R400-R600", distance: "3.8 km", urgency: "Normal", image: "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=400", clientRating: 4.6, postedTime: "2d ago" },
  ];

  const heroSlides = [
    { 
      title: "Level up to Meerkat Tier",
      subtitle: "Complete 5 more tasks to unlock priority access! 🦘",
      bgColor: "bg-gradient-to-br from-primary/90 to-primary",
      textColor: "text-primary-foreground",
      buttonText: "View Progress",
      badge: "5 Tasks Away",
      badgeColor: "bg-primary-foreground/20 text-primary-foreground border-primary-foreground/30",
      image: "https://images.unsplash.com/photo-1552664730-d307ca884978?w=400"
    },
    { 
      title: "Boost Your Earnings",
      subtitle: "Get verified for priority jobs and instant payouts 💰",
      bgColor: "bg-gradient-to-br from-blue-500 to-blue-600",
      textColor: "text-white",
      buttonText: "Get Verified",
      badge: "Priority Access",
      badgeColor: "bg-white/20 text-white border-white/30",
      image: "https://images.unsplash.com/photo-1579621970563-ebec7560ff3e?w=400"
    },
    { 
      title: "Top Performer 🏆",
      subtitle: "You're in the top 15% this week. Keep it up!",
      bgColor: "bg-gradient-to-br from-pink-500 to-rose-500",
      textColor: "text-white",
      buttonText: "View Stats",
      badge: "Top 15%",
      badgeColor: "bg-yellow-400 text-pink-900 border-yellow-500",
      image: "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=400"
    }
  ];

  const promos = [
    { icon: Timer, text: "Complete 3 tasks today and earn a R50 bonus!" },
    { icon: Award, text: "Get KYC verified for instant payouts & priority matching." },
    { icon: Target, text: "Refer fellow taskers. Earn R100 per signup!" },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col w-full sm:max-w-[375px] sm:mx-auto pb-20">
      {/* Header with gradient */}
      <div className="bg-primary-solid px-3 pb-2.5 rounded-b-xl border-b border-border">
        <div className="flex items-center justify-between mb-2.5 pt-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full overflow-hidden border border-border">
              <img src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100" alt="Profile" className="w-full h-full object-cover" />
            </div>
            <div className="flex flex-col leading-tight">
              <div className="text-[15px] font-semibold text-primary-foreground">Welcome back, Thabo 🦁</div>
              <div className="text-xs text-primary-foreground/90">Ready to earn today?</div>
            </div>
          </div>
          <button className="relative min-w-[44px] min-h-[44px] flex items-center justify-center active:scale-95 transition-transform">
            <Bell className="w-[22px] h-[22px] text-primary-foreground" />
            <span className="absolute top-1 right-1 min-w-[14px] h-[14px] px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center border border-border">5</span>
          </button>
        </div>
        
        {/* Search Bar - Pill shaped */}
        <button className="w-full flex items-center gap-2 bg-card border border-border rounded-full px-3 py-2.5 min-h-[44px] active:bg-muted transition-colors">
          <Search className="w-[18px] h-[18px] text-muted-foreground flex-shrink-0" />
          <span className="text-[13px] text-muted-foreground flex-1 text-left">Search for tasks near you…</span>
          <Mic className="w-[18px] h-[18px] text-muted-foreground flex-shrink-0" />
        </button>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto overscroll-contain pb-28">
        {/* Hero Carousel with gradients */}
        <div className="px-3 pt-2.5 pb-3">
          <div className="flex gap-3 overflow-x-auto scrollbar-hide snap-x snap-mandatory pb-2">
            {heroSlides.map((slide, idx) => (
              <div
                key={idx}
                className={`snap-start shrink-0 w-[90%] rounded-2xl flex items-stretch relative overflow-hidden group shadow-lg hover:shadow-xl transition-all duration-300 active:scale-[0.98] min-h-[107px] ${slide.bgColor} ${slide.textColor}`}
              >
                {/* Text Content - Left Side */}
                <div className="flex flex-col justify-between flex-1 z-10 p-3 pr-1.5">
                  <div>
                    {slide.badge && (
                      <span className={`inline-block mb-1.5 font-bold text-[8px] px-1.5 py-0.5 border rounded ${slide.badgeColor}`}>
                        {slide.badge}
                      </span>
                    )}
                    <h3 className="text-sm font-black mb-1 leading-tight drop-shadow-sm">
                      {slide.title}
                    </h3>
                    {slide.subtitle && (
                      <p className="text-[10px] opacity-95 leading-snug">
                        {slide.subtitle}
                      </p>
                    )}
                  </div>
                  <button className="bg-white text-gray-900 hover:bg-white/90 shadow-lg w-fit font-bold mt-2 px-2.5 py-1 rounded-full text-[11px] h-auto flex items-center gap-1">
                    {slide.buttonText}
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                
                {/* Image - Right Side */}
                <div className="relative w-[45%] flex items-center justify-center overflow-hidden">
                  <img 
                    src={slide.image} 
                    alt={slide.title}
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-l from-transparent via-transparent to-current opacity-40" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Stats Cards with color accents */}
        <div className="px-3 pb-3">
          <h2 className="text-[15px] font-semibold text-foreground mb-2.5">Your Stats</h2>
          <div className="grid grid-cols-2 gap-2">
            {stats.map((stat) => (
              <button
                key={stat.label}
                className={`border-2 border-border rounded-lg bg-card ${stat.bgColor} p-3 flex flex-col gap-1.5 min-h-[72px] hover:scale-[0.98] active:scale-95 transition-all shadow-sm hover:shadow-md`}
              >
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 flex items-center justify-center flex-shrink-0">
                    <stat.icon className={`w-4 h-4 ${stat.color}`} />
                  </div>
                  <div className="text-xs font-medium text-muted-foreground text-left">{stat.label}</div>
                </div>
                <div className="text-xl font-bold text-foreground">{stat.value}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Available Tasks */}
        <div className="px-3 pb-3 flex flex-col gap-2 border-t border-border pt-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-foreground">Available Tasks Near You</h2>
            <button className="text-xs text-primary font-semibold">View All →</button>
          </div>
          <div className="flex gap-2 overflow-x-auto scrollbar-hide">
            {availableTasks.map((task, idx) => (
              <button key={idx} className="min-w-[260px] border border-border rounded-lg bg-card p-2 flex flex-col gap-2 active:scale-[0.98] transition-transform text-left">
                <div className="w-full h-[100px] rounded-md overflow-hidden border border-border relative">
                  <img src={task.image} alt={task.title} className="w-full h-full object-cover" />
                  {task.urgency === "Urgent" && (
                    <div className="absolute top-2 left-2 text-[10px] font-bold border border-destructive px-2 py-1 rounded-full bg-destructive text-destructive-foreground">
                      🔥 {task.urgency}
                    </div>
                  )}
                </div>
                <div className="text-[13px] font-semibold text-foreground">{task.title}</div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <MapPin className="w-3 h-3" />
                  <span>{task.location} • {task.distance}</span>
                </div>
                <div className="flex gap-1.5 flex-wrap">
                  <div className="text-[11px] font-semibold border border-border px-2 py-1 rounded-full bg-success text-success-foreground">
                    {task.budget}
                  </div>
                  <div className="text-[11px] font-semibold border border-border px-2 py-1 rounded-full text-muted-foreground bg-input">
                    ★ {task.clientRating}
                  </div>
                </div>
                <div className="flex items-center justify-between mt-1">
                  <div className="text-xs text-muted-foreground flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {task.postedTime}
                  </div>
                  <div className="text-xs font-semibold text-primary">Apply →</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Earnings Summary */}
        <div className="px-3 pb-3 border-t border-border pt-3">
          <h2 className="text-[15px] font-semibold text-foreground mb-2">This Week's Earnings</h2>
          <div className="border border-border rounded-lg bg-gradient-to-br from-success/10 to-card p-3 flex items-center justify-between">
            <div className="flex flex-col gap-1">
              <div className="text-xs text-muted-foreground">Total Earned</div>
              <div className="text-2xl font-bold text-foreground">R4,320</div>
              <div className="text-xs text-success font-semibold flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                +18% from last week
              </div>
            </div>
            <button className="px-3 py-2 rounded-full bg-primary text-primary-foreground text-xs font-semibold">
              Withdraw
            </button>
          </div>
        </div>

        {/* Tier Progress */}
        <div className="px-3 pb-3 border-t border-border pt-3">
          <div className="border border-border rounded-lg bg-gradient-to-br from-warning/10 to-card p-3">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-warning" />
                <span className="text-[13px] font-semibold text-foreground">Tier Progress</span>
              </div>
              <div className="text-[11px] font-bold border border-warning bg-warning text-warning-foreground px-2 py-1 rounded-full">
                Warthog 🐗
              </div>
            </div>
            <div className="h-2 bg-input rounded-full overflow-hidden border border-border mb-2">
              <div className="h-full bg-warning rounded-full transition-all duration-500" style={{ width: "85%" }} />
            </div>
            <div className="flex items-center justify-between">
              <div className="text-xs text-muted-foreground">85% toward Meerkat Tier</div>
              <button className="text-xs font-semibold text-primary">Details →</button>
            </div>
          </div>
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

      <BottomNav />

      {/* Floating Action Button */}
      <button className="fixed right-4 bottom-[88px] w-12 h-12 rounded-full gradient-primary border border-border flex items-center justify-center shadow-lg active:scale-95 transition-transform z-40">
        <Plus className="w-5 h-5 text-primary-foreground" />
      </button>
    </div>
  );
};

export default TaskerHome;
