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

      <main className="max-w-lg mx-auto px-4 py-6">
        {/* Profile Header */}
        <div 
          className="rounded-3xl p-6 mb-6 text-white"
          style={{ background: 'linear-gradient(135deg, hsl(199, 89%, 55%), hsl(175, 80%, 45%))' }}
        >
          <div className="flex items-start gap-4">
            <Avatar className="w-20 h-20 border-4 border-white/30">
              <AvatarImage src="" alt="Thabo Mokoena" />
              <AvatarFallback className="bg-white/20 text-white text-2xl font-bold">
                T
              </AvatarFallback>
            </Avatar>

            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h2 className="text-2xl font-bold">Thabo Mokoena</h2>
                <CheckCircle className="w-5 h-5" />
              </div>
              <p className="text-white/90 text-sm mb-3">
                Handyman • Plumbing Expert
              </p>
              <div className="flex items-center gap-2">
                <Badge className="bg-white/20 text-white border-0 rounded-full">
                  <Award className="w-3 h-3 mr-1" />
                  Warthog Tier
                </Badge>
                <Badge className="bg-white/20 text-white border-0 rounded-full">
                  KYC Verified
                </Badge>
              </div>
            </div>
          </div>

          <Button
            variant="secondary"
            className="w-full mt-4 rounded-full bg-white/20 text-white border-0 hover:bg-white/30"
          >
            Edit Profile
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          {profileStats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="bg-card rounded-2xl shadow-card border border-border/50 p-4 text-center"
              >
                <Icon className="w-5 h-5 text-primary mx-auto mb-2" />
                <div className="text-xl font-bold text-foreground">
                  {stat.value}
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  {stat.label}
                </div>
              </div>
            );
          })}
        </div>

        {/* Reviews Section */}
        <div className="bg-card rounded-2xl shadow-card border border-border/50 p-4 mb-6">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-foreground">Reviews</h3>
            <Button variant="link" className="text-primary p-0 h-auto">
              View All
            </Button>
          </div>

          <div className="flex items-center gap-2 mb-3">
            <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
            <span className="text-2xl font-bold text-foreground">4.8</span>
            <span className="text-muted-foreground">(89 reviews)</span>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground w-8">5★</span>
              <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-amber-400 w-[85%]"></div>
              </div>
              <span className="text-sm text-muted-foreground w-8">76</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground w-8">4★</span>
              <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-amber-400 w-[10%]"></div>
              </div>
              <span className="text-sm text-muted-foreground w-8">9</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground w-8">3★</span>
              <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-amber-400 w-[3%]"></div>
              </div>
              <span className="text-sm text-muted-foreground w-8">3</span>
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
                className={`w-full bg-card rounded-2xl shadow-card border border-border/50 p-4 flex items-center justify-between transition-smooth hover:shadow-elevated ${
                  item.danger ? "text-destructive" : ""
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-5 h-5" />
                  <span className="font-medium">{item.label}</span>
                </div>
                <div className="flex items-center gap-2">
                  {item.badge && (
                    <Badge variant="secondary" className="rounded-full">
                      {item.badge}
                    </Badge>
                  )}
                  <ChevronRight className="w-5 h-5 text-muted-foreground" />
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
