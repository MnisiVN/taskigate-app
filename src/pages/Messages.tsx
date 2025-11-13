import { TopNav } from "@/components/TopNav";
import { BottomNav } from "@/components/BottomNav";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { formatDistanceToNow } from "date-fns";

const conversations = [
  {
    id: "1",
    name: "Sarah van Zyl",
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah",
    lastMessage: "I'll be there in 15 minutes",
    timestamp: new Date(Date.now() - 2 * 60 * 1000), // 2 minutes ago
    unread: 2,
    taskTitle: "Fix kitchen tap",
    status: "In Progress",
  },
  {
    id: "2",
    name: "Michael Dlamini",
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Michael",
    lastMessage: "Can you share some photos?",
    timestamp: new Date(Date.now() - 1 * 60 * 60 * 1000), // 1 hour ago
    unread: 0,
    taskTitle: "Garden maintenance",
    status: "Awaiting Review",
  },
  {
    id: "3",
    name: "Thabo Mokoena",
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Thabo",
    lastMessage: "Perfect! I've submitted my bid",
    timestamp: new Date(Date.now() - 3 * 60 * 60 * 1000), // 3 hours ago
    unread: 1,
    taskTitle: "Paint bedroom walls",
    status: "Open",
  },
  {
    id: "4",
    name: "Linda Nkosi",
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Linda",
    lastMessage: "Thank you for the great service!",
    timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // 1 day ago
    unread: 0,
    taskTitle: "Air conditioner service",
    status: "Completed",
  },
  {
    id: "5",
    name: "John Smith",
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=John",
    lastMessage: "When can you start the work?",
    timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
    unread: 0,
    taskTitle: "TV wall mounting",
    status: "Open",
  },
];

export default function Messages() {
  return (
    <div className="min-h-screen pb-20">
      <TopNav userName="User" />

      <main className="max-w-lg mx-auto px-4 py-4 space-y-4">
        {/* Header */}
        <div className="animate-fade-in">
          <h1 className="text-xl font-bold text-foreground mb-1">
            Messages
          </h1>
          <p className="text-xs text-muted-foreground">
            {conversations.filter(c => c.unread > 0).length} unread conversations
          </p>
        </div>

        {/* Conversations List */}
        <div className="space-y-2">
          {conversations.map((conv) => (
            <div
              key={conv.id}
              className="bg-card rounded-xl shadow-card border border-border p-3 transition-smooth hover:shadow-elevated active:scale-[0.98] cursor-pointer"
            >
              <div className="flex items-center gap-3">
                {/* Avatar with unread indicator */}
                <div className="relative">
                  <Avatar className="w-12 h-12 rounded-xl shrink-0">
                    <AvatarImage src={conv.avatar} alt={conv.name} />
                    <AvatarFallback className="bg-gradient-primary text-white font-semibold rounded-xl">
                      {conv.name.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  {conv.unread > 0 && (
                    <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-primary text-white text-[10px] font-bold flex items-center justify-center border-2 border-background">
                      {conv.unread}
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  {/* Name & Time */}
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <h3 className={`text-sm font-semibold truncate ${conv.unread > 0 ? 'text-foreground' : 'text-foreground/80'}`}>
                      {conv.name}
                    </h3>
                    <span className="text-[10px] text-muted-foreground shrink-0">
                      {formatDistanceToNow(conv.timestamp, { addSuffix: true })}
                    </span>
                  </div>

                  {/* Task Title & Status */}
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className="text-[10px] text-muted-foreground truncate">
                      {conv.taskTitle}
                    </span>
                    <Badge
                      variant={conv.status === "In Progress" ? "default" : conv.status === "Completed" ? "secondary" : "outline"}
                      className="text-[9px] px-1.5 py-0 rounded-full shrink-0"
                    >
                      {conv.status}
                    </Badge>
                  </div>

                  {/* Last Message */}
                  <p className={`text-xs truncate ${conv.unread > 0 ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
                    {conv.lastMessage}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Empty State */}
        {conversations.length === 0 && (
          <div className="text-center py-16 animate-fade-in">
            <div className="text-5xl mb-3">💬</div>
            <h3 className="text-base font-semibold text-foreground mb-1">
              No messages yet
            </h3>
            <p className="text-xs text-muted-foreground">
              Start a task to begin chatting with taskers
            </p>
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
