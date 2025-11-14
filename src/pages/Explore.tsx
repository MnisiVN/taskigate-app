import { BottomNav } from "@/components/BottomNav";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import { Search, Mic, SlidersHorizontal, Droplets, Lightbulb, Sparkles, Scissors, Laptop, Plus } from "lucide-react";
import homeMaintenanceImg from "@/assets/category-home-maintenance.jpg";
import techSupportImg from "@/assets/category-tech-support.jpg";
import beautyGroomingImg from "@/assets/category-beauty-grooming.jpg";
import carCareImg from "@/assets/category-car-care.jpg";
import deliveryMovingImg from "@/assets/category-delivery-moving.jpg";
import gardenOutdoorImg from "@/assets/category-garden-outdoor.jpg";

const chipFilters = [
  { label: "Trending", variant: "success" as const },
  { label: "New Tasks", variant: "secondary" as const },
  { label: "Top Rated", variant: "accent" as const },
  { label: "Nearby", variant: "default" as const },
  { label: "Remote Only", variant: "default" as const },
];

const heroSlides = [
  { emoji: "🧰", title: "Home Repairs near you", subtitle: "Book verified pros.", gradient: "gradient-quaternary" },
  { emoji: "💅", title: "Beauty & Wellness at home", subtitle: "Explore trusted taskers.", gradient: "gradient-secondary" },
  { emoji: "🚚", title: "Delivery & Moving made simple", subtitle: "Post in minutes.", gradient: "gradient-secondary" },
  { emoji: "💳", title: "TradeSafe Escrow", subtitle: "Always secure, always fair.", gradient: "gradient-quaternary" },
];

const categories = [
  { label: "Home Maintenance", image: homeMaintenanceImg },
  { label: "Tech Support", image: techSupportImg },
  { label: "Beauty & Grooming", image: beautyGroomingImg },
  { label: "Car Care", image: carCareImg },
  { label: "Delivery & Moving", image: deliveryMovingImg },
  { label: "Garden & Outdoor", image: gardenOutdoorImg },
];

const featuredTaskers = [
  { name: "Tebogo M.", role: "Electrician • Cape Town", rating: "4.9", reviews: "210", avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop" },
  { name: "Ayanda K.", role: "Cleaner • Johannesburg", rating: "4.8", reviews: "165", avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&h=200&fit=crop" },
  { name: "Lerato P.", role: "Plumber • Pretoria", rating: "4.7", reviews: "98", avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&h=200&fit=crop" },
];

const offers = [
  { emoji: "🎁", title: "Refer a friend", subtitle: "Earn R50 instantly.", gradient: "gradient-quaternary" },
  { emoji: "🔒", title: "KYC verified?", subtitle: "Get priority bidding.", gradient: "gradient-secondary" },
  { emoji: "💰", title: "Complete 3 tasks", subtitle: "Get R100 reward.", gradient: "gradient-tertiary" },
];

const newTasks = [
  { title: "Assemble IKEA wardrobe", distance: "1.2 km", time: "3 days left", price: "R450 • Fixed", chips: ["Verified Client", "Urgent", "Home Maint."], image: "https://images.unsplash.com/photo-1600725935160-f67ee4f6084a?w=300&h=200&fit=crop" },
  { title: "Deep clean bachelor flat", distance: "0.9 km", time: "Today", price: "R500 • Fixed", chips: ["Cleaning", "Verified"], image: "https://images.unsplash.com/photo-1758975715211-3f56eb1056ab?w=300&h=200&fit=crop" },
  { title: "Install new plug point", distance: "2.8 km", time: "2 days left", price: "R300–R550", chips: ["Electrical", "Match 81%"], image: "https://images.unsplash.com/photo-1590327813360-fdbca9ec1cc6?w=300&h=200&fit=crop" },
  { title: "Paint accent wall", distance: "4.0 km", time: "Weekend", price: "R1,500 • Fixed", chips: ["Painting", "Urgent"], image: "https://images.unsplash.com/photo-1688372199140-cade7ae820fe?w=300&h=200&fit=crop" },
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
  return (
    <div className="min-h-screen pb-20 relative">
      {/* Discover Header */}
      <div className="gradient-primary px-3 py-3 flex flex-col gap-2.5 border-b border-border">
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
              variant={chip.variant === "default" ? "outline" : "default"}
              className={`rounded-lg px-2.5 py-2 text-xs font-medium whitespace-nowrap cursor-pointer active:scale-95 transition-transform ${
                chip.variant === "success" ? "bg-success text-success-foreground hover:bg-success/90" :
                chip.variant === "secondary" ? "bg-secondary text-secondary-foreground hover:bg-secondary/90" :
                chip.variant === "accent" ? "bg-accent text-accent-foreground hover:bg-accent/90" :
                "hover:bg-muted/50"
              }`}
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
          {categories.map((cat, idx) => (
            <button
              key={idx}
              className="h-[92px] border border-border rounded-lg overflow-hidden relative active:scale-[0.98] transition-transform"
            >
              <img 
                src={cat.image} 
                alt={cat.label}
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
              <div className="relative h-full p-2 flex flex-col justify-end">
                <div className="text-xs font-semibold text-left text-white">{cat.label}</div>
              </div>
            </button>
          ))}
        </div>

        {/* Featured Taskers */}
        <div className="flex items-center justify-between px-3 py-2 border-t border-border">
          <h2 className="text-[15px] font-semibold">Featured Taskers ⭐</h2>
          <span className="text-xs text-muted-foreground">See all</span>
        </div>
        <div className="flex gap-2.5 overflow-x-auto scrollbar-hide px-3 pb-1">
          {featuredTaskers.map((tasker, idx) => (
            <div key={idx} className="min-w-[220px] bg-card border border-border rounded-lg p-2.5 flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <Avatar className="w-12 h-12 border-2 border-primary">
                  <AvatarImage src={tasker.avatar} />
                </Avatar>
                <div className="flex flex-col gap-0.5">
                  <div className="text-[13px] font-semibold">{tasker.name}</div>
                  <div className="text-xs text-muted-foreground">{tasker.role}</div>
                </div>
              </div>
              <div className="text-xs">⭐ {tasker.rating} ({tasker.reviews})</div>
              <div className="flex gap-1.5 flex-wrap">
                <Badge className="text-[11px] px-1.5 py-0.5 bg-success text-success-foreground">✅ Verified</Badge>
                <Badge className="text-[11px] px-1.5 py-0.5 bg-secondary text-secondary-foreground">Top Rated</Badge>
              </div>
              <button className="self-start px-2 py-1.5 rounded-lg border border-primary bg-primary text-primary-foreground text-xs font-semibold active:scale-95 transition-transform">
                View Profile
              </button>
            </div>
          ))}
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
          {newTasks.map((task, idx) => (
            <div key={idx} className="bg-card border border-border rounded-lg overflow-hidden">
              <div className="w-full h-[92px] border-b border-border">
                <img src={task.image} alt={task.title} className="w-full h-full object-cover" />
              </div>
              <div className="p-2 flex flex-col gap-1.5">
                <div className="text-[13px] font-semibold leading-tight">{task.title}</div>
                <div className="text-[11px] text-muted-foreground">{task.distance} • {task.time}</div>
                <div className="text-xs font-semibold">{task.price}</div>
                <div className="flex flex-wrap gap-1.5">
                  {task.chips.map((chip, chipIdx) => (
                    <Badge
                      key={chipIdx}
                      variant="outline"
                      className={`text-[10px] px-1.5 py-0.5 ${
                        chip.includes("Verified") || chip.includes("Client") ? "bg-success text-success-foreground" :
                        chip === "Urgent" ? "bg-warning text-warning-foreground" :
                        ""
                      }`}
                    >
                      {chip}
                    </Badge>
                  ))}
                </div>
                <button className="mt-1 px-2 py-2 rounded-lg border border-primary bg-primary text-primary-foreground text-xs font-medium text-center active:scale-95 transition-transform">
                  Bid Now
                </button>
              </div>
            </div>
          ))}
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
      <button className="fixed right-4 bottom-[88px] w-12 h-12 rounded-full gradient-quaternary border border-border flex items-center justify-center shadow-lg active:scale-95 transition-transform z-40">
        <Plus className="w-5 h-5 text-primary-foreground" />
      </button>

      <BottomNav />
    </div>
  );
}
