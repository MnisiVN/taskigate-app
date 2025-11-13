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
  ChevronDown,
  Wrench,
  Droplet,
  Zap,
  Hammer,
  PaintBucket,
} from "lucide-react";
import { useState } from "react";

const profileStats = [
  { label: "Tasks Completed", value: "47", icon: CheckCircle },
  { label: "Total Earned", value: "R12,450", icon: DollarSign },
  { label: "Rating", value: "4.8", icon: Star },
];

const skills = [
  { icon: Wrench, name: "General Handyman", level: "Expert" },
  { icon: Droplet, name: "Plumbing", level: "Expert" },
  { icon: Zap, name: "Electrical Work", level: "Intermediate" },
  { icon: Hammer, name: "Carpentry", level: "Advanced" },
  { icon: PaintBucket, name: "Painting", level: "Advanced" },
];

const menuItems = [
  { icon: Award, label: "Tier Benefits", badge: "Warthog 🐗" },
  { icon: DollarSign, label: "Payment Methods" },
  { icon: Settings, label: "Settings" },
  { icon: HelpCircle, label: "Help & Support" },
  { icon: LogOut, label: "Log Out", danger: true },
];

export default function Profile() {
  const [skillsExpanded, setSkillsExpanded] = useState(false);

  return (
    <div className="min-h-screen pb-20">
      <TopNav userName="Thabo" />

      <main className="max-w-lg mx-auto px-4 py-6">
        {/* Profile Header */}
        <div className="bg-card rounded-2xl shadow-card border border-border/50 p-6 mb-6">
          <div className="flex items-start gap-4">
            <Avatar className="w-16 h-16 border-2 border-border">
              <AvatarImage src="" alt="Thabo Mokoena" />
              <AvatarFallback className="bg-primary/10 text-primary text-xl font-bold">
                T
              </AvatarFallback>
            </Avatar>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h2 className="text-lg font-bold text-foreground truncate">Thabo Mokoena</h2>
                <CheckCircle className="w-4 h-4 text-primary flex-shrink-0" />
              </div>
              <p className="text-muted-foreground text-xs mb-3 truncate">
                Handyman • Plumbing Expert
              </p>
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant="secondary" className="rounded-full text-xs">
                  <Award className="w-3 h-3 mr-1" />
                  Warthog Tier
                </Badge>
                <Badge variant="secondary" className="rounded-full text-xs">
                  KYC Verified
                </Badge>
              </div>
            </div>
          </div>

          <Button
            variant="secondary"
            className="w-full mt-4 rounded-full"
          >
            Edit Profile
          </Button>
        </div>

        {/* Skills Section */}
        <div className="bg-card rounded-2xl shadow-card border border-border/50 mb-6 overflow-hidden">
          <button
            onClick={() => setSkillsExpanded(!skillsExpanded)}
            className="w-full p-4 flex items-center justify-between hover:bg-muted/30 transition-colors"
          >
            <div className="flex items-center gap-2">
              <Wrench className="w-5 h-5 text-primary" />
              <h3 className="font-semibold text-foreground">Skills & Expertise</h3>
              <Badge variant="secondary" className="rounded-full text-xs">
                {skills.length}
              </Badge>
            </div>
            <ChevronDown
              className={`w-5 h-5 text-muted-foreground transition-transform ${
                skillsExpanded ? "rotate-180" : ""
              }`}
            />
          </button>

          {skillsExpanded && (
            <div className="px-4 pb-4 space-y-2">
              {skills.map((skill) => {
                const Icon = skill.icon;
                return (
                  <div
                    key={skill.name}
                    className="flex items-center justify-between p-3 bg-muted/30 rounded-xl"
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="w-4 h-4 text-primary" />
                      <span className="text-sm font-medium text-foreground">
                        {skill.name}
                      </span>
                    </div>
                    <Badge variant="secondary" className="rounded-full text-xs">
                      {skill.level}
                    </Badge>
                  </div>
                );
              })}
            </div>
          )}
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
