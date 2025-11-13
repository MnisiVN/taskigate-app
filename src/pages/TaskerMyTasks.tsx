import { BottomNav } from "@/components/BottomNav";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import { 
  Bell, Search, Compass, Plus, MessageSquare, Wallet, Clock, Scale, 
  LayoutGrid, BadgeCheck, Rocket, Star, CheckCircle, MoreHorizontal, 
  Play, CheckSquare, Wrench, Settings
} from "lucide-react";

const quickActions = [
  { icon: Play, label: "Tasks to Start", gradient: "from-secondary to-success" },
  { icon: CheckSquare, label: "Submit Completion", gradient: "from-secondary to-accent" },
  { icon: MessageSquare, label: "New Messages", gradient: "from-secondary to-success" },
  { icon: Wallet, label: "Awaiting Payment", gradient: "from-warning to-secondary" },
  { icon: Star, label: "Leave Reviews", gradient: "from-secondary to-accent" },
  { icon: Scale, label: "View Disputes", gradient: "from-secondary to-success" },
];

const tabs = [
  { icon: LayoutGrid, label: "All", active: true },
  { icon: Clock, label: "Bids Submitted" },
  { icon: BadgeCheck, label: "Assigned / Funded" },
  { icon: Rocket, label: "In Progress" },
  { icon: Star, label: "Awaiting Approval" },
  { icon: CheckCircle, label: "Completed" },
  { icon: Scale, label: "Disputed" },
];

const tasks = [
  {
    title: "Fix broken gate latch.",
    category: "Home Maintenance",
    status: "Assigned / Funded",
    statusColor: "blue",
    client: { name: "Ntsako M.", avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&h=100&fit=crop" },
    started: "Started today",
    price: "R450 • Fixed",
    location: "2 km away",
    escrow: { status: "FUNDED", progress: 50, timeline: [true, true, false, false], subtitle: "Funds held securely in escrow." },
    actions: { primary: "Start Task", secondary: "Details" },
  },
  {
    title: "Install curtain rails in lounge.",
    category: "Handyman",
    status: "In Progress",
    statusColor: "blue",
    client: { name: "Zinhle D.", avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop" },
    started: "Started 3 days ago",
    price: "R650 • Fixed",
    location: "5 km away",
    escrow: { status: "FUNDED", progress: 75, timeline: [true, true, true, false], subtitle: "Update progress to keep the client informed." },
    actions: { primary: "Update Progress", secondary: "Open Chat" },
  },
  {
    title: "Deep clean 2-bedroom apartment.",
    category: "Cleaning",
    status: "Awaiting Approval",
    statusColor: "warn",
    client: { name: "Lerato K.", avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&h=100&fit=crop" },
    started: "Submitted yesterday",
    price: "R900 • Fixed",
    location: "7 km away",
    escrow: { status: "DELIVERED", progress: 85, timeline: [true, true, true, true], subtitle: "Pending client approval to release payment." },
    actions: { primary: "Submit Evidence", secondary: "Request Amendment" },
  },
  {
    title: "Assemble study desk and chair.",
    category: "Furniture",
    status: "Completed",
    statusColor: "green",
    client: { name: "Thandi P.", avatar: "https://images.unsplash.com/photo-1489424731084-a5d8b219a5bb?w=100&h=100&fit=crop" },
    started: "Completed 2 days ago",
    price: "R520 • Fixed",
    location: "4 km away",
    escrow: { status: "RELEASED", progress: 100, timeline: [true, true, true, true], subtitle: "Payment released. Great job! 🎉" },
    actions: { primary: "Leave Reply", secondary: "View Review" },
  },
  {
    title: "Paint kitchen cabinets (matte).",
    category: "Painting",
    status: "Disputed",
    statusColor: "warn",
    client: { name: "Ayanda K.", avatar: "https://images.unsplash.com/photo-1463453091185-61582044d556?w=100&h=100&fit=crop" },
    started: "In dispute • 1 day",
    price: "R1,800 • Fixed",
    location: "11 km away",
    escrow: { status: "HOLD", progress: 75, timeline: [true, true, true, false], subtitle: "Under review by support team." },
    actions: { primary: "View Dispute", secondary: "Open Chat" },
  },
];

export default function TaskerMyTasks() {
  return (
    <div className="min-h-screen pb-20 relative bg-background">
      {/* Header */}
      <div className="bg-gradient-to-br from-success to-secondary px-3 py-3 flex flex-col gap-2.5 border-b border-border">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Avatar className="w-10 h-10 border-2 border-accent">
              <AvatarImage src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop" />
            </Avatar>
            <div className="flex flex-col leading-tight">
              <div className="text-base font-semibold text-primary-foreground">My Tasks 🔧</div>
              <div className="text-xs text-primary-foreground">All your bids, progress, and payments in one place.</div>
            </div>
          </div>
          <button className="relative p-2 rounded-lg bg-card border border-border active:scale-95 transition-transform">
            <Bell className="w-[18px] h-[18px] text-foreground" />
            <div className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-accent"></div>
          </button>
        </div>

        {/* Search Row */}
        <div className="flex items-center gap-2">
          <div className="flex-1 flex items-center gap-2 bg-card border border-border rounded-2xl px-3 py-2.5">
            <Search className="w-[18px] h-[18px] text-muted-foreground" />
            <span className="text-[13px] text-muted-foreground flex-1">Search tasks by client or title…</span>
            <Compass className="w-[18px] h-[18px] text-muted-foreground" />
          </div>
          <button className="px-3 py-2.5 rounded-lg border border-border bg-card text-xs font-semibold active:scale-95 transition-transform">
            Filters
          </button>
        </div>
      </div>

      <main className="max-w-lg mx-auto flex flex-col gap-3">
        {/* Earnings Summary */}
        <div className="px-3 pt-2.5">
          <div className="border border-border rounded-2xl bg-gradient-to-br from-secondary to-success p-3 flex flex-col gap-2 text-primary-foreground">
            <div className="text-[13px] font-semibold flex items-center gap-1.5">
              <Wallet className="w-[18px] h-[18px]" />
              <span>💰 This Month's Earnings</span>
            </div>
            <div className="text-[22px] font-bold">R4,320</div>
            <div className="text-xs opacity-90">+3 tasks completed • +R350 pending release</div>
            <div className="flex items-center justify-between gap-2 mt-1">
              <button className="px-2.5 py-2 rounded-lg bg-card text-foreground border border-border text-xs font-medium active:scale-95 transition-transform">
                View Wallet →
              </button>
              <div className="flex-1 flex flex-col gap-1">
                <div className="flex items-center justify-between text-xs">
                  <span>Goal R6,000 (Meerkat Tier)</span>
                  <span className="text-[11px] opacity-75">72%</span>
                </div>
                <div className="h-1.5 bg-muted rounded-full overflow-hidden border border-border">
                  <div className="h-full bg-gradient-to-r from-secondary to-success" style={{ width: "72%" }} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="px-3 pt-1">
          <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1.5">
            {quickActions.map((action, idx) => {
              const Icon = action.icon;
              return (
                <button
                  key={idx}
                  className={`min-w-[148px] px-2.5 py-2.5 rounded-2xl bg-gradient-to-br ${action.gradient} border border-border flex items-center gap-2 text-primary-foreground text-xs font-semibold active:scale-95 transition-transform`}
                >
                  <Icon className="w-[18px] h-[18px]" />
                  <span>{action.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Status Tabs */}
        <div className="flex gap-2 overflow-x-auto scrollbar-hide px-3 pb-1">
          {tabs.map((tab, idx) => {
            const Icon = tab.icon;
            return (
              <button
                key={idx}
                className={`px-2.5 py-2 rounded-2xl border flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap active:scale-95 transition-all ${
                  tab.active
                    ? "bg-gradient-to-br from-secondary to-success text-primary-foreground border-transparent"
                    : "bg-card border-border text-foreground hover:bg-muted/50"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* List Header */}
        <div className="flex items-center justify-between px-3 py-2 border-t border-border">
          <h2 className="text-[15px] font-semibold">Your Task Pipeline</h2>
          <span className="text-xs text-muted-foreground">Updated just now</span>
        </div>

        {/* Task Cards */}
        <div className="flex flex-col gap-2.5 px-3 pb-2">
          {tasks.map((task, idx) => (
            <div key={idx} className="bg-card border border-border rounded-2xl overflow-hidden">
              <div className="p-2.5 flex flex-col gap-2">
                {/* Top Row */}
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm font-semibold leading-tight flex-1">{task.title}</div>
                  <div className="flex gap-1.5 flex-shrink-0">
                    <Badge variant="outline" className="text-[11px] px-1.5 py-0.5">
                      {task.category}
                    </Badge>
                    <Badge
                      className={`text-[11px] px-1.5 py-0.5 ${
                        task.statusColor === "blue"
                          ? "bg-secondary text-secondary-foreground"
                          : task.statusColor === "green"
                          ? "bg-success text-success-foreground"
                          : "bg-warning text-warning-foreground"
                      }`}
                    >
                      {task.status}
                    </Badge>
                  </div>
                </div>

                {/* Info Grid */}
                <div className="grid grid-cols-2 gap-1.5 text-xs">
                  <div className="flex items-center gap-2">
                    <Avatar className="w-7 h-7 border border-border">
                      <AvatarImage src={task.client.avatar} />
                    </Avatar>
                    <span className="font-semibold">By: {task.client.name}</span>
                  </div>
                  <div className="text-right">{task.price}</div>
                  <div>{task.started}</div>
                  <div className="text-right">{task.location}</div>
                </div>

                {/* Escrow Box */}
                <div className="mt-1 border border-border rounded-lg p-2 bg-input flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <div>Escrow • {task.escrow.status}</div>
                    <div className="text-[11px] text-muted-foreground">TradeSafe</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {task.escrow.timeline.map((completed, tIdx) => (
                      <div key={tIdx} className="flex items-center flex-1">
                        <div
                          className={`w-2.5 h-2.5 rounded-full border ${
                            completed
                              ? tIdx === task.escrow.timeline.lastIndexOf(true)
                                ? "bg-secondary border-secondary"
                                : "bg-success border-success"
                              : "bg-muted border-border"
                          }`}
                        />
                        {tIdx < task.escrow.timeline.length - 1 && (
                          <div className="flex-1 h-0.5 bg-gradient-to-r from-secondary to-success"></div>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between text-[10px] text-muted-foreground">
                    <div>FUNDED</div>
                    <div>INITIATED</div>
                    <div>DELIVERED</div>
                    <div>RELEASED</div>
                  </div>
                  <div className="text-[11px] text-muted-foreground">{task.escrow.subtitle}</div>
                </div>

                {/* Divider */}
                <div className="h-0.5 bg-gradient-to-r from-secondary to-success rounded-full opacity-70"></div>

                {/* Bottom Row */}
                <div className="flex items-center justify-between gap-2">
                  <button className="px-2.5 py-2 rounded-lg border border-border bg-card text-xs font-medium active:scale-95 transition-transform">
                    {task.actions.secondary}
                  </button>
                  <div className="flex gap-2">
                    <button className="px-2.5 py-2 rounded-lg border border-primary bg-primary text-primary-foreground text-xs font-medium active:scale-95 transition-transform">
                      {task.actions.primary}
                    </button>
                    <button className="p-2 rounded-lg border border-border bg-card active:scale-95 transition-transform">
                      <MoreHorizontal className="w-[18px] h-[18px]" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}

          {/* Empty State */}
          <div className="hidden mt-2 p-4 border border-dashed border-border rounded-2xl bg-gradient-to-b from-secondary to-muted flex-col items-center gap-2.5 text-center">
            <div className="w-[120px] h-[120px] rounded-2xl bg-card border border-border flex items-center justify-center">
              <Wrench className="w-12 h-12 text-foreground" />
            </div>
            <div className="text-sm font-semibold">No active tasks yet.</div>
            <div className="text-xs text-muted-foreground">Explore open tasks and start earning today!</div>
            <button className="px-3 py-2.5 rounded-2xl bg-gradient-to-br from-secondary to-success text-primary-foreground border border-border text-[13px] font-semibold active:scale-95 transition-transform">
              Browse Tasks
            </button>
          </div>
        </div>
      </main>

      {/* FAB */}
      <button className="fixed right-4 bottom-[88px] px-3 py-3 rounded-full bg-gradient-to-br from-secondary to-success text-primary-foreground border border-border flex items-center gap-2 text-[13px] font-semibold shadow-lg active:scale-95 transition-transform z-40">
        <Settings className="w-5 h-5" />
        <span>Work Hub</span>
      </button>

      <BottomNav />
    </div>
  );
}
