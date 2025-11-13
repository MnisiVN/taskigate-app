import { BottomNav } from "@/components/BottomNav";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { 
  ShieldCheck, Pencil, Paperclip, Settings, Wallet, LineChart, 
  Briefcase, MessageSquare, Banknote, Megaphone, LogOut, Shield, 
  Gift, HelpCircle
} from "lucide-react";

export default function Profile() {
  const stats = [
    { label: "Earnings (MTD)", value: "R4,320" },
    { label: "Rating", value: "4.8 ★" },
    { label: "Tier Progress", value: "Meerkat → 85%" },
    { label: "Tasks Completed", value: "26" },
  ];

  const performance = [
    { label: "Response Rate", value: "95%" },
    { label: "Win Rate", value: "72%" },
    { label: "Avg. Completion", value: "2.1 days" },
    { label: "Repeat Clients", value: "9%" },
  ];

  const actionTiles = [
    { icon: Briefcase, label: "My Bids / My Tasks" },
    { icon: MessageSquare, label: "Messages" },
    { icon: Banknote, label: "Escrows & Payments" },
    { icon: Paperclip, label: "KYC Documents" },
    { icon: Megaphone, label: "Reviews & Feedback" },
    { icon: Settings, label: "App Settings" },
  ];

  const reviews = [
    {
      name: "Lerato P.",
      avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop",
      stars: "★★★★★",
      text: "Reliable and professional!",
      date: "2 days ago",
    },
    {
      name: "Zinhle D.",
      avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&h=100&fit=crop",
      stars: "★★★★★",
      text: "Great communication and quality work.",
      date: "5 days ago",
    },
    {
      name: "Thandi P.",
      avatar: "https://images.unsplash.com/photo-1489424731084-a5d8b219a5bb?w=100&h=100&fit=crop",
      stars: "★★★★☆",
      text: "Job done well and on time.",
      date: "1 week ago",
    },
  ];

  const promos = [
    {
      icon: Shield,
      title: "Secure payments via TradeSafe Escrow",
      subtitle: "Protected until task completion",
      action: "Learn More →",
    },
    {
      icon: Gift,
      title: "Refer a friend — Earn R50",
      subtitle: "Share your code and get rewards",
      action: "Invite →",
    },
    {
      icon: HelpCircle,
      title: "Need help? Visit Support Center",
      subtitle: "FAQs, tickets, and guides",
      action: "Open →",
    },
  ];

  return (
    <div className="min-h-screen pb-20 relative bg-background">
      {/* Top Header */}
      <div className="px-3 pt-4 pb-3 bg-gradient-to-br from-secondary via-success to-accent border-b border-border">
        {/* Role Switcher - Demo */}
        <div className="absolute top-3 right-3 flex gap-1.5 border border-border bg-card rounded-full p-1">
          <button className="px-2 py-1 rounded-full bg-secondary text-secondary-foreground text-[11px] font-semibold">
            Tasker
          </button>
          <button className="px-2 py-1 rounded-full text-muted-foreground text-[11px] font-semibold">
            Client
          </button>
        </div>

        <div className="flex flex-col items-center gap-2.5">
          <div className="w-[84px] h-[84px] rounded-full p-0.5 border-2 border-success bg-card">
            <Avatar className="w-full h-full">
              <AvatarImage src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop" />
            </Avatar>
          </div>
          <div className="text-base font-semibold text-primary-foreground">Ntsako M.</div>
          <div className="text-xs text-primary-foreground opacity-95">Verified Tasker • Lion Tier 🦁</div>
          
          <div className="flex gap-2">
            <Badge className="bg-success text-success-foreground border-transparent flex items-center gap-1.5 text-[11px] px-2 py-1">
              <ShieldCheck className="w-4 h-4" />
              <span>Verified</span>
            </Badge>
          </div>

          <div className="flex gap-2 flex-wrap justify-center mt-1">
            <button className="px-2.5 py-2 rounded-lg border border-border bg-card text-xs font-medium flex items-center gap-1.5 active:scale-95 transition-transform">
              <Pencil className="w-[18px] h-[18px]" />
              <span>Edit Profile</span>
            </button>
            <button className="px-2.5 py-2 rounded-lg border border-border bg-card text-xs font-medium flex items-center gap-1.5 active:scale-95 transition-transform">
              <Paperclip className="w-[18px] h-[18px]" />
              <span>KYC Docs</span>
            </button>
            <button className="px-2.5 py-2 rounded-lg border border-border bg-card text-xs font-medium flex items-center gap-1.5 active:scale-95 transition-transform">
              <Settings className="w-[18px] h-[18px]" />
              <span>Settings</span>
            </button>
          </div>
        </div>
      </div>

      <main className="max-w-lg mx-auto flex flex-col">
        {/* Stats Grid */}
        <div className="px-3 pt-3">
          <div className="grid grid-cols-2 gap-2">
            {stats.map((stat, idx) => (
              <div
                key={idx}
                className="border border-border rounded-2xl bg-gradient-to-br from-secondary to-muted p-3 flex flex-col gap-1.5"
              >
                <div className="text-xs text-muted-foreground">{stat.label}</div>
                <div className="text-base font-bold">{stat.value}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Wallet Card */}
        <div className="mx-3 mt-3 border border-border rounded-2xl bg-gradient-to-br from-accent to-secondary p-3 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <div className="text-[13px] font-semibold text-primary-foreground">Wallet Balance</div>
            <div className="text-xl font-bold text-primary-foreground">R1,250</div>
          </div>
          <div className="text-xs text-primary-foreground opacity-90">
            Withdraw anytime via TradeSafe.
          </div>
          <div className="flex gap-2 mt-1">
            <button className="flex-1 px-3 py-2.5 rounded-lg border border-primary bg-primary text-primary-foreground text-xs font-medium flex items-center justify-center gap-2 active:scale-95 transition-transform">
              <Wallet className="w-[18px] h-[18px]" />
              <span>Withdraw Funds</span>
            </button>
            <button className="flex-1 px-3 py-2.5 rounded-lg border border-border bg-transparent text-foreground text-xs font-medium flex items-center justify-center gap-2 active:scale-95 transition-transform">
              <LineChart className="w-[18px] h-[18px]" />
              <span>View Ledger</span>
            </button>
          </div>
          <div className="flex gap-2 mt-1">
            <Badge variant="outline" className="text-[11px] px-2 py-0.5 bg-card">Visa</Badge>
            <Badge variant="outline" className="text-[11px] px-2 py-0.5 bg-card">EFT</Badge>
            <Badge variant="outline" className="text-[11px] px-2 py-0.5 bg-card">Instant EFT</Badge>
          </div>
        </div>

        {/* Tier Progress Banner */}
        <div className="mx-3 mt-2 border border-border rounded-2xl bg-gradient-to-br from-secondary to-success p-3 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold text-primary-foreground">
              You're 85% toward Leopard Tier 🐆
            </div>
            <button className="text-xs font-semibold text-primary-foreground border border-white/50 px-2 py-1 rounded-full active:scale-95 transition-transform">
              View Tier Benefits →
            </button>
          </div>
          <div className="h-2 bg-card border border-border rounded-full overflow-hidden flex items-center">
            <div className="h-full w-[85%] bg-gradient-to-r from-success to-accent"></div>
          </div>
          <div className="flex justify-between text-[10px] text-primary-foreground mt-1">
            <div>Warthog</div>
            <div>Meerkat</div>
            <div>Leopard</div>
            <div>Elephant</div>
            <div>Lion</div>
          </div>
        </div>

        {/* Performance Overview */}
        <div className="mx-3 mt-2 border border-border rounded-2xl bg-card p-3 flex flex-col gap-2.5">
          <div className="text-sm font-semibold">Performance Overview</div>
          <div className="grid grid-cols-2 gap-2">
            {performance.map((metric, idx) => (
              <div
                key={idx}
                className="border border-border rounded-lg bg-input p-2.5 flex flex-col gap-1"
              >
                <div className="text-xs text-muted-foreground">{metric.label}</div>
                <div className="text-base font-bold">{metric.value}</div>
                <div className="h-6 rounded-md bg-gradient-to-r from-secondary to-muted"></div>
              </div>
            ))}
          </div>
        </div>

        {/* Action Tiles */}
        <div className="px-3 pt-1 pb-2 grid grid-cols-2 gap-2">
          {actionTiles.map((tile, idx) => {
            const Icon = tile.icon;
            return (
              <button
                key={idx}
                className="border border-border rounded-2xl bg-gradient-to-br from-secondary to-muted p-3 flex items-center gap-2.5 active:scale-95 transition-transform"
              >
                <Icon className="w-5 h-5 text-foreground flex-shrink-0" />
                <div className="text-[13px] font-semibold text-left">{tile.label}</div>
              </button>
            );
          })}
        </div>

        {/* Reviews */}
        <div className="flex items-center justify-between px-3 py-2">
          <h2 className="text-[15px] font-semibold">Recent Reviews 🌟</h2>
          <span className="text-xs text-muted-foreground">See all</span>
        </div>
        <div className="px-3 pb-2 flex gap-2.5 overflow-x-auto scrollbar-hide">
          {reviews.map((review, idx) => (
            <button
              key={idx}
              className="min-w-[220px] border border-border rounded-2xl bg-gradient-to-br from-success to-secondary p-2.5 flex flex-col gap-2 active:scale-95 transition-transform"
            >
              <div className="flex items-center gap-2">
                <Avatar className="w-8 h-8 border border-border">
                  <AvatarImage src={review.avatar} />
                </Avatar>
                <div className="flex flex-col gap-0.5 text-left">
                  <div className="text-xs font-semibold text-primary-foreground">{review.name}</div>
                  <div className="text-xs text-primary-foreground">{review.stars}</div>
                </div>
              </div>
              <div className="text-xs text-primary-foreground text-left">{review.text}</div>
              <div className="text-[11px] text-primary-foreground opacity-90 text-left">{review.date}</div>
            </button>
          ))}
        </div>

        {/* Promos & Support */}
        <div className="px-3 pb-2 flex flex-col gap-2">
          {promos.map((promo, idx) => {
            const Icon = promo.icon;
            return (
              <button
                key={idx}
                className="border border-border rounded-2xl bg-gradient-to-br from-secondary to-muted p-2.5 flex items-center justify-between gap-2.5 active:scale-95 transition-transform"
              >
                <div className="flex items-center gap-2">
                  <Icon className="w-5 h-5 text-foreground flex-shrink-0" />
                  <div className="flex flex-col gap-0.5 text-left">
                    <div className="text-[13px] font-semibold">{promo.title}</div>
                    <div className="text-xs text-muted-foreground">{promo.subtitle}</div>
                  </div>
                </div>
                <Badge variant="outline" className="text-xs px-2 py-1 bg-card flex-shrink-0">
                  {promo.action}
                </Badge>
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div className="mx-3 mb-3 border-t border-border pt-2 flex flex-col gap-2">
          <button className="text-[13px] text-muted-foreground text-left active:opacity-70 transition-opacity">
            Privacy Policy
          </button>
          <button className="text-[13px] text-muted-foreground text-left active:opacity-70 transition-opacity">
            Terms & Conditions
          </button>
          <button className="mt-1 px-3 py-2.5 rounded-lg border border-destructive bg-transparent text-destructive text-[13px] font-semibold flex items-center justify-center gap-2 active:scale-95 transition-transform">
            <LogOut className="w-[18px] h-[18px]" />
            <span>Logout</span>
          </button>
        </div>
      </main>

      <BottomNav />
    </div>
  );
}
