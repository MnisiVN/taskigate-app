import { BottomNav } from "@/components/BottomNav";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { 
  ArrowLeft, Search, SlidersHorizontal, Inbox, Briefcase, LayoutDashboard, 
  Scale, LifeBuoy, ChevronRight, Paperclip, Receipt, MoreHorizontal, 
  Camera, CircleDollarSign, ShieldAlert, Mic, Send, MessageSquare, RefreshCcw
} from "lucide-react";

const pinnedChats = [
  { title: "Fix plumbing leak", subtitle: "In Progress • Escrow Funded" },
  { title: "Beauty service booking", subtitle: "Awaiting Review" },
  { title: "Delivery job", subtitle: "Funded" },
];

const conversations = [
  {
    id: "1",
    name: "Lerato P.",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop",
    lastMessage: "Sure, I can start tomorrow morning.",
    time: "2h ago",
    unread: 2,
    online: true,
    taskTitle: "Install kitchen shelves",
    taskStatus: "In Progress • Escrow Funded 💰",
    hasAttachment: true,
    isClient: true,
  },
  {
    id: "2",
    name: "Zinhle D.",
    avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&h=100&fit=crop",
    lastMessage: "Please share a quick photo update once rails are mounted.",
    time: "5h ago",
    unread: 0,
    online: false,
    taskTitle: "Curtain rails in lounge",
    taskStatus: "In Progress",
    hasAttachment: false,
    isClient: false,
  },
  {
    id: "3",
    name: "Thandi P.",
    avatar: "https://images.unsplash.com/photo-1489424731084-a5d8b219a5bb?w=100&h=100&fit=crop",
    lastMessage: "I'm reviewing the photos now, will confirm shortly.",
    time: "Yesterday",
    unread: 1,
    online: true,
    taskTitle: "Deep clean apartment",
    taskStatus: "Awaiting Approval",
    hasAttachment: false,
    isClient: true,
  },
  {
    id: "4",
    name: "Ayanda K.",
    avatar: "https://images.unsplash.com/photo-1463453091185-61582044d556?w=100&h=100&fit=crop",
    lastMessage: "Support has requested additional photos for the cabinets.",
    time: "2d",
    unread: 0,
    online: false,
    taskTitle: "Paint kitchen cabinets",
    taskStatus: "Dispute",
    hasAttachment: false,
    isClient: false,
  },
];

const filterChips = [
  { icon: Inbox, label: "All Chats", active: true },
  { icon: Briefcase, label: "Active Tasks", active: false },
  { icon: LayoutDashboard, label: "Completed", active: false },
  { icon: Scale, label: "Disputes", active: false },
  { icon: LifeBuoy, label: "Support", active: false },
];

const actionChips = [
  { icon: RefreshCcw, label: "Request Change" },
  { icon: Camera, label: "Submit Proof" },
  { icon: CircleDollarSign, label: "Escrow Status" },
  { icon: ShieldAlert, label: "Open Dispute" },
];

export default function Messages() {
  return (
    <div className="min-h-screen pb-20 relative bg-background">
      {/* Top Navigation Bar */}
      <div className="bg-gradient-to-br from-secondary via-success to-accent px-3 py-2.5 flex items-center justify-between border-b border-border rounded-b-xl">
        <div className="flex items-center gap-2.5">
          <button className="p-2 rounded-lg bg-card border border-border active:scale-95 transition-transform">
            <ArrowLeft className="w-[18px] h-[18px] text-foreground" />
          </button>
          <div className="text-base font-semibold text-primary-foreground">Messages 💬</div>
        </div>
        <div className="flex items-center gap-2">
          <button className="p-2 rounded-lg bg-card border border-border active:scale-95 transition-transform">
            <Search className="w-[18px] h-[18px] text-foreground" />
          </button>
          <button className="p-2 rounded-lg bg-card border border-border active:scale-95 transition-transform">
            <SlidersHorizontal className="w-[18px] h-[18px] text-foreground" />
          </button>
        </div>
      </div>

      <main className="max-w-lg mx-auto flex flex-col">
        {/* Primary Tabs */}
        <div className="px-2 py-2 flex gap-2 overflow-x-auto scrollbar-hide">
          {filterChips.map((chip, idx) => {
            const Icon = chip.icon;
            return (
              <button
                key={idx}
                className={`px-3 py-2 rounded-full border flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap active:scale-95 transition-all ${
                  chip.active
                    ? "bg-gradient-to-br from-secondary to-success text-primary-foreground border-transparent"
                    : "bg-card border-border text-foreground"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{chip.label}</span>
              </button>
            );
          })}
        </div>

        {/* Pinned Conversations */}
        <div className="flex items-center justify-between px-3 py-2">
          <h2 className="text-[15px] font-semibold">Pinned Conversations 📌</h2>
          <span className="text-xs text-muted-foreground">Tap to open</span>
        </div>
        <div className="px-3 pb-2 flex gap-2.5 overflow-x-auto scrollbar-hide">
          {pinnedChats.map((chat, idx) => (
            <button
              key={idx}
              className="min-w-[180px] border border-border rounded-2xl bg-gradient-to-br from-secondary to-muted p-2.5 flex flex-col gap-1.5 active:scale-95 transition-transform"
            >
              <div className="text-[13px] font-semibold text-left">{chat.title}</div>
              <div className="text-xs text-muted-foreground text-left">{chat.subtitle}</div>
            </button>
          ))}
        </div>

        {/* Conversations */}
        <div className="flex items-center justify-between px-3 py-2">
          <h2 className="text-[15px] font-semibold">Conversations</h2>
          <span className="text-xs text-muted-foreground">Sorted by recent</span>
        </div>

        {/* Chat List */}
        <div className="flex flex-col px-2 pb-3">
          {conversations.map((conv) => (
            <button
              key={conv.id}
              className={`flex gap-2.5 p-2.5 rounded-2xl border bg-card items-center m-1.5 active:scale-[0.98] transition-all ${
                conv.unread > 0 ? "border-secondary" : "border-border"
              }`}
            >
              {/* Avatar with status */}
              <div className="relative">
                <Avatar className={`w-12 h-12 border-2 ${conv.isClient ? "border-secondary" : "border-success"}`}>
                  <AvatarImage src={conv.avatar} />
                </Avatar>
                <div
                  className={`absolute bottom-0.5 right-0.5 w-2.5 h-2.5 rounded-full ${
                    conv.online ? "bg-success" : "bg-muted"
                  }`}
                />
              </div>

              {/* Content */}
              <div className="flex-1 flex flex-col gap-1 text-left min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-semibold truncate">{conv.name}</div>
                  <div className="text-[11px] text-muted-foreground flex-shrink-0">{conv.time}</div>
                </div>

                <div className="flex items-center gap-1.5">
                  {conv.hasAttachment && (
                    <div className="w-[18px] h-[18px] rounded-md border border-border bg-input flex items-center justify-center flex-shrink-0">
                      <Paperclip className="w-3.5 h-3.5 text-muted-foreground" />
                    </div>
                  )}
                  <div className="text-xs text-muted-foreground truncate flex-1">{conv.lastMessage}</div>
                  {conv.unread > 0 && (
                    <Badge className="min-w-[20px] h-5 px-1.5 rounded-full bg-secondary text-secondary-foreground text-[11px] font-bold flex-shrink-0">
                      {conv.unread}
                    </Badge>
                  )}
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  <Badge variant="outline" className="text-[11px] px-2 py-0.5">
                    {conv.taskTitle}
                  </Badge>
                  <Badge variant="outline" className="text-[11px] px-2 py-0.5">
                    {conv.taskStatus}
                  </Badge>
                </div>
              </div>

              <ChevronRight className="w-5 h-5 text-muted-foreground flex-shrink-0" />
            </button>
          ))}
        </div>

        {/* In-Chat Preview Example */}
        <div className="mx-3 mb-3 border border-border rounded-2xl bg-card overflow-hidden">
          {/* Chat Banner */}
          <div className="p-2.5 bg-gradient-to-r from-secondary to-success flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Receipt className="w-[18px] h-[18px] text-primary-foreground" />
              <div className="flex flex-col gap-0.5">
                <div className="text-[13px] font-bold text-primary-foreground">Fix plumbing leak</div>
                <div className="text-xs text-primary-foreground opacity-90">Escrow Funded 💰 • In Progress</div>
              </div>
            </div>
            <button className="p-1 active:scale-95 transition-transform">
              <MoreHorizontal className="w-5 h-5 text-primary-foreground" />
            </button>
          </div>

          {/* Chat Body */}
          <div className="p-2.5 flex flex-col gap-2 bg-input">
            <div className="text-[11px] text-muted-foreground text-center">🟢 Online • Typing…</div>
            
            <div className="flex">
              <div className="max-w-[72%] px-3 py-2.5 rounded-2xl text-[13px] leading-snug bg-gradient-to-br from-success to-secondary text-primary-foreground border border-border">
                Hi! I'm on site in 20 minutes. Will share photos once I start.
              </div>
            </div>

            <div className="text-[11px] text-muted-foreground text-center my-1">10:02</div>

            <div className="flex justify-end">
              <div className="max-w-[72%] px-3 py-2.5 rounded-2xl text-[13px] leading-snug bg-gradient-to-br from-secondary to-accent text-primary-foreground border border-border">
                Great, thanks! Please confirm parts cost on arrival.
              </div>
            </div>

            <div className="flex">
              <div className="max-w-[72%] px-3 py-2.5 rounded-2xl text-[13px] leading-snug bg-gradient-to-br from-success to-secondary text-primary-foreground border border-border">
                Attached initial leak photo below.
              </div>
            </div>

            <div className="flex">
              <div className="w-[88px] h-16 rounded-xl border border-border overflow-hidden bg-card">
                <img
                  src="https://images.unsplash.com/photo-1607472586893-edb57bdc0e39?w=200&h=150&fit=crop"
                  alt="Plumbing leak"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Action Bar */}
          <div className="p-2 flex gap-2 overflow-x-auto scrollbar-hide bg-card border-t border-border">
            {actionChips.map((action, idx) => {
              const Icon = action.icon;
              return (
                <button
                  key={idx}
                  className="flex items-center gap-1.5 px-2.5 py-2 rounded-full border border-border bg-gradient-to-br from-secondary to-muted text-xs font-semibold whitespace-nowrap active:scale-95 transition-transform"
                >
                  <Icon className="w-4 h-4" />
                  <span>{action.label}</span>
                </button>
              );
            })}
          </div>

          {/* Composer */}
          <div className="p-2 flex items-center gap-2 border-t border-border bg-card">
            <button className="p-2 active:scale-95 transition-transform">
              <Paperclip className="w-[18px] h-[18px] text-foreground" />
            </button>
            <div className="flex-1 flex items-center gap-2 border border-border rounded-full bg-input px-2.5 py-2">
              <span className="text-[13px] text-muted-foreground flex-1">Write a message…</span>
              <Mic className="w-[18px] h-[18px] text-muted-foreground" />
            </div>
            <button className="px-3 py-2 rounded-full bg-gradient-to-br from-success to-secondary text-primary-foreground border border-border text-xs font-semibold active:scale-95 transition-transform">
              Send
            </button>
          </div>
        </div>

        {/* Empty State (hidden by default) */}
        <div className="hidden mx-3 mb-3 p-4 border border-dashed border-border rounded-2xl bg-gradient-to-b from-secondary to-muted flex-col items-center gap-2.5 text-center">
          <div className="w-[120px] h-[120px] rounded-2xl bg-card border border-border flex items-center justify-center">
            <MessageSquare className="w-12 h-12 text-muted-foreground" />
          </div>
          <div className="text-sm font-semibold">No messages yet!</div>
          <div className="text-xs text-muted-foreground">
            Start chatting with clients once you place or receive bids.
          </div>
          <button className="px-3 py-2.5 rounded-full bg-gradient-to-br from-secondary to-success text-primary-foreground border border-border text-[13px] font-semibold active:scale-95 transition-transform">
            Browse Tasks
          </button>
        </div>
      </main>

      {/* FAB */}
      <button className="fixed right-4 bottom-[88px] w-[52px] h-[52px] rounded-full bg-gradient-to-br from-secondary to-success text-primary-foreground border border-border flex items-center justify-center shadow-lg active:scale-95 transition-transform z-40">
        <Send className="w-5 h-5" />
      </button>

      <BottomNav />
    </div>
  );
}
