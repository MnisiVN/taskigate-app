import { BottomNav } from "@/components/BottomNav";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import { Bell, Search, Pencil, Plus, MessageSquare, Wallet, Clock, Scale, LayoutGrid, Hourglass, BadgeCheck, Rocket, Star, CheckCircle, MoreHorizontal, Hammer } from "lucide-react";

const quickActions = [
  { icon: Plus, label: "Post New Task", gradient: "from-secondary to-success" },
  { icon: MessageSquare, label: "View Messages", gradient: "from-secondary to-accent" },
  { icon: Wallet, label: "View Payments", gradient: "from-secondary to-success" },
  { icon: Clock, label: "Awaiting Review", gradient: "from-warning to-secondary" },
  { icon: Scale, label: "Open Disputes", gradient: "from-secondary to-accent" },
];

const tabs = [
  { icon: LayoutGrid, label: "All", active: true },
  { icon: Hourglass, label: "Awaiting Bids" },
  { icon: BadgeCheck, label: "Assigned / Funded" },
  { icon: Rocket, label: "In Progress" },
  { icon: Star, label: "Awaiting Review" },
  { icon: CheckCircle, label: "Completed" },
  { icon: Scale, label: "Disputed" },
];

const tasks = [
  {
    title: "Fix bathroom sink leak.",
    category: "Plumbing",
    status: "In Progress",
    statusColor: "blue",
    posted: "Posted 2 days ago",
    price: "R350 • Fixed price",
    location: "Johannesburg • 5 km",
    bids: "4 bids received",
    escrow: { status: "FUNDED", progress: 65, subtitle: "Funds held securely via TradeSafe Escrow." },
    timeline: [true, true, true, false, false],
    tasker: { name: "Sipho M.", rating: "4.8", avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop" },
    action: "Chat with Tasker",
  },
  {
    title: "Assemble IKEA wardrobe.",
    category: "Furniture",
    status: "Awaiting Bids",
    statusColor: "warn",
    posted: "Posted today",
    price: "R450 • Fixed",
    location: "Randburg • 3 km",
    bids: "0 bids received",
    timeline: [true, false, false, false, false],
    action: "View Bids",
  },
  {
    title: "Paint living room accent wall.",
    category: "Painting",
    status: "Awaiting Review",
    statusColor: "blue",
    posted: "Posted 5 days ago",
    price: "R1,500 • Fixed",
    location: "Sandton • 7 km",
    bids: "3 bids received",
    escrow: { status: "DELIVERED", progress: 85, subtitle: "Task delivered. Release funds after approval." },
    timeline: [true, true, true, true, false],
    tasker: { name: "Lerato P.", rating: "4.7", avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop" },
    action: "Approve Completion",
  },
  {
    title: "Laptop setup & antivirus.",
    category: "IT Support",
    status: "Completed",
    statusColor: "green",
    posted: "Completed yesterday",
    price: "R800 • Fixed",
    location: "Roodepoort • 9 km",
    bids: "5 bids received",
    escrow: { status: "RELEASED", progress: 100, subtitle: "Funds released to tasker." },
    timeline: [true, true, true, true, true],
    tasker: { name: "Thabo N.", rating: "4.9", avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&h=100&fit=crop" },
    action: "Leave Review",
  },
  {
    title: "Move 1-bedroom flat.",
    category: "Moving",
    status: "Disputed",
    statusColor: "warn",
    posted: "Posted 3 days ago",
    price: "R1,200 • Fixed",
    location: "Midrand • 11 km",
    bids: "2 bids received",
    timeline: [true, true, true, false, false],
    tasker: { name: "Ayanda K.", rating: "4.6", avatar: "https://images.unsplash.com/photo-1463453091185-61582044d556?w=100&h=100&fit=crop" },
    action: "Open Dispute",
  },
];

export default function MyTasks() {
  return (
    <div className="min-h-screen pb-20 relative">
      {/* Header */}
      <div className="bg-gradient-to-br from-secondary to-success px-3 py-3 flex flex-col gap-2.5 border-b border-border">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Avatar className="w-9 h-9 border-2 border-card">
              <AvatarImage src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&h=100&fit=crop" />
            </Avatar>
            <div className="flex flex-col leading-tight">
              <div className="text-base font-semibold">My Tasks 💼</div>
              <div className="text-xs text-secondary-foreground">Track, review, and manage your posted tasks.</div>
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
            <span className="text-[13px] text-muted-foreground flex-1">Search tasks by name or category…</span>
            <Pencil className="w-[18px] h-[18px] text-muted-foreground" />
          </div>
          <button className="px-3 py-2.5 rounded-lg border border-border bg-card text-xs font-semibold active:scale-95 transition-transform">
            Filters
          </button>
        </div>
      </div>

      <main className="max-w-lg mx-auto flex flex-col gap-3">
        {/* Quick Actions - Sticky */}
        <div className="sticky top-0 z-10 px-3 pt-1.5 pb-1.5 bg-gradient-to-b from-background via-background to-transparent">
          <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-0.5">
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
          <h2 className="text-[15px] font-semibold">Your Tasks</h2>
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
                  <div>{task.posted}</div>
                  <div className="text-right">{task.price}</div>
                  <div>{task.location}</div>
                  <div className="text-right">{task.bids}</div>
                </div>

                {/* Escrow Box */}
                {task.escrow && (
                  <div className="mt-1 border border-border rounded-lg p-2 bg-input flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <div>Escrow • {task.escrow.status}</div>
                      <div className="text-[11px] text-muted-foreground">TradeSafe</div>
                    </div>
                    <div className="h-1.5 bg-muted rounded-full overflow-hidden border border-border">
                      <div
                        className="h-full bg-gradient-to-r from-secondary to-success"
                        style={{ width: `${task.escrow.progress}%` }}
                      />
                    </div>
                    <div className="text-[11px] text-muted-foreground">{task.escrow.subtitle}</div>
                  </div>
                )}

                {/* Timeline */}
                <div className="mt-1">
                  <div className="flex items-center gap-1.5">
                    {task.timeline.map((completed, timeIdx) => (
                      <div key={timeIdx} className="flex items-center flex-1">
                        <div
                          className={`w-2.5 h-2.5 rounded-full border ${
                            completed
                              ? "bg-success border-success"
                              : timeIdx === task.timeline.indexOf(true) + 1
                              ? "bg-secondary border-secondary"
                              : "bg-muted border-border"
                          }`}
                        />
                        {timeIdx < task.timeline.length - 1 && (
                          <div className="flex-1 h-0.5 bg-border"></div>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between text-[10px] text-muted-foreground mt-0.5">
                    <div>Awaiting Bids</div>
                    <div>Assigned</div>
                    <div>In Progress</div>
                    <div>Review</div>
                    <div>Done</div>
                  </div>
                </div>

                {/* Bottom Row */}
                <div className="flex items-center justify-between gap-2 mt-1">
                  {task.tasker ? (
                    <div className="flex items-center gap-2">
                      <Avatar className="w-7 h-7 border border-border">
                        <AvatarImage src={task.tasker.avatar} />
                      </Avatar>
                      <div className="text-xs font-semibold flex items-center gap-1">
                        {task.tasker.name} • ⭐ {task.tasker.rating}
                      </div>
                    </div>
                  ) : (
                    <div className="text-[11px] text-muted-foreground">No tasker yet</div>
                  )}
                  <div className="flex gap-2">
                    <button className="px-2.5 py-2 rounded-lg border border-primary bg-primary text-primary-foreground text-xs font-medium active:scale-95 transition-transform">
                      {task.action}
                    </button>
                    <button className="p-2 rounded-lg border border-border bg-card active:scale-95 transition-transform">
                      <MoreHorizontal className="w-[18px] h-[18px]" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}

          {/* Empty State (hidden by default) */}
          <div className="hidden mt-4 p-4 border border-dashed border-border rounded-2xl bg-gradient-to-b from-secondary to-muted flex-col items-center gap-2.5 text-center">
            <div className="w-[120px] h-[120px] rounded-2xl bg-card border border-border flex items-center justify-center">
              <Hammer className="w-12 h-12 text-foreground" />
            </div>
            <div className="text-sm font-semibold">No tasks yet!</div>
            <div className="text-xs text-muted-foreground">Post your first task and get bids within minutes.</div>
            <button className="px-3 py-2.5 rounded-2xl bg-gradient-to-br from-secondary to-success text-primary-foreground border border-border text-[13px] font-semibold active:scale-95 transition-transform">
              Post a Task
            </button>
          </div>
        </div>
      </main>

      {/* FAB */}
      <button className="fixed right-4 bottom-[88px] px-3.5 py-3 rounded-full bg-gradient-to-br from-secondary to-success text-primary-foreground border border-border flex items-center gap-2 text-[13px] font-semibold shadow-lg active:scale-95 transition-transform z-40">
        <Plus className="w-5 h-5" />
        <span>Post Task</span>
      </button>

      <BottomNav />
    </div>
  );
}
