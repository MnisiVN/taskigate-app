import { TopNav } from "@/components/TopNav";
import { BottomNav } from "@/components/BottomNav";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Star,
  Award,
  DollarSign,
  Settings,
  HelpCircle,
  LogOut,
  ChevronRight,
  CheckCircle,
} from "lucide-react";

const profileStats = [
  { label: "Tasks Completed", value: "47", icon: CheckCircle },
  { label: "Total Earned", value: "R12,450", icon: DollarSign },
  { label: "Rating", value: "4.8", icon: Star },
];

const menuItems = [
  { icon: Award, label: "Tier Benefits", badge: "Warthog 🐗" },
  { icon: DollarSign, label: "Payment Methods" },
  { icon: Settings, label: "Settings" },
  { icon: HelpCircle, label: "Help & Support" },
  { icon: LogOut, label: "Log Out", danger: true },
];

export default function Profile() {
  return (
    <div className="min-h-screen pb-24">
      <TopNav userName="Thabo" />

      <main className="max-w-lg mx-auto px-4 py-4 space-y-4">
        {/* Profile Header */}
        <div className="bg-gradient-primary rounded-2xl p-4 text-white animate-fade-in">
          <div className="flex items-start gap-3">
            <Avatar className="w-16 h-16 border-4 border-white/30 rounded-xl">
              <AvatarImage src="" alt="Thabo Mokoena" />
              <AvatarFallback className="bg-white/20 text-white text-xl font-bold rounded-xl">
                T
              </AvatarFallback>
            </Avatar>

            <div className="flex-1">
              <div className="flex items-center gap-2 mb-0.5">
                <h2 className="text-lg font-bold">Thabo Mokoena</h2>
                <CheckCircle className="w-4 h-4" />
              </div>
              <p className="text-white/90 text-xs mb-2">
                Handyman • Plumbing Expert
              </p>
              <div className="flex items-center gap-1.5 flex-wrap">
                <Badge className="bg-white/20 text-white border-0 rounded-full text-[9px] px-2 py-0.5">
                  <Award className="w-3 h-3 mr-1" />
                  Warthog Tier
                </Badge>
                <Badge className="bg-white/20 text-white border-0 rounded-full text-[9px] px-2 py-0.5">
                  KYC Verified
                </Badge>
              </div>
            </div>
          </div>

          <Button
            variant="secondary"
            size="sm"
            className="w-full mt-3 rounded-full bg-white/20 text-white border-0 hover:bg-white/30 text-xs h-8"
          >
            Edit Profile
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-2">
          {profileStats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="bg-card rounded-xl shadow-card border border-border p-3 text-center"
              >
                <Icon className="w-4 h-4 text-primary mx-auto mb-1.5" />
                <div className="text-lg font-bold text-foreground">
                  {stat.value}
                </div>
                <div className="text-[10px] text-muted-foreground mt-0.5">
                  {stat.label}
                </div>
              </div>
            );
          })}
        </div>

        {/* Reviews Section */}
        <div className="bg-card rounded-xl shadow-card border border-border p-3">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-semibold text-foreground">Reviews</h3>
            <Button variant="link" className="text-primary p-0 h-auto text-xs">
              View All
            </Button>
          </div>

          <div className="flex items-center gap-2 mb-2">
            <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
            <span className="text-xl font-bold text-foreground">4.8</span>
            <span className="text-xs text-muted-foreground">(89 reviews)</span>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-muted-foreground w-6">5★</span>
              <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-amber-400 w-[85%]"></div>
              </div>
              <span className="text-[10px] text-muted-foreground w-6">76</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-muted-foreground w-6">4★</span>
              <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-amber-400 w-[10%]"></div>
              </div>
              <span className="text-[10px] text-muted-foreground w-6">9</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-muted-foreground w-6">3★</span>
              <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-amber-400 w-[3%]"></div>
              </div>
              <span className="text-[10px] text-muted-foreground w-6">3</span>
            </div>
          </div>
        </div>

        {/* Menu Items */}
        <div className="space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                className={`w-full bg-card rounded-xl shadow-card border border-border p-3 flex items-center justify-between transition-smooth hover:shadow-elevated active:scale-[0.98] ${
                  item.danger ? "text-destructive" : ""
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4" />
                  <span className="text-sm font-medium">{item.label}</span>
                </div>
                <div className="flex items-center gap-2">
                  {item.badge && (
                    <Badge variant="secondary" className="rounded-full text-[9px] px-2 py-0">
                      {item.badge}
                    </Badge>
                  )}
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </div>
              </button>
            );
          })}
        </div>
      </main>

      <BottomNav />
    </div>
  );
}
