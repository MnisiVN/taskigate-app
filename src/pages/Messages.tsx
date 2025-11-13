import { TopNav } from "@/components/TopNav";
import { BottomNav } from "@/components/BottomNav";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ChevronRight } from "lucide-react";

const conversations = [
  {
    id: "1",
    name: "Sarah van Zyl",
    avatar: "",
    lastMessage: "I'll be there in 15 minutes",
    time: "2m ago",
    unread: 2,
    taskTitle: "Fix kitchen tap",
    status: "In Progress",
  },
  {
    id: "2",
    name: "Michael Dlamini",
    avatar: "",
    lastMessage: "Can you share some photos?",
    time: "1h ago",
    unread: 0,
    taskTitle: "Garden maintenance",
    status: "Awaiting Review",
  },
  {
    id: "3",
    name: "Thabo Mokoena",
    avatar: "",
    lastMessage: "Perfect! I've submitted my bid",
    time: "3h ago",
    unread: 1,
    taskTitle: "Paint bedroom walls",
    status: "Open",
  },
  {
    id: "4",
    name: "Linda Nkosi",
    avatar: "",
    lastMessage: "Thank you for the great service!",
    time: "1d ago",
    unread: 0,
    taskTitle: "Air conditioner service",
    status: "Completed",
  },
];

export default function Messages() {
  return (
    <div className="min-h-screen pb-24">
      <TopNav userName="User" />

      <main className="max-w-lg mx-auto px-4 py-6">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-foreground mb-2">
            Messages
          </h1>
          <p className="text-muted-foreground">
            Stay connected with your tasks
          </p>
        </div>

        {/* Conversations List */}
        <div className="space-y-3">
          {conversations.map((conv) => (
            <div
              key={conv.id}
              className="bg-card rounded-2xl shadow-card border border-border/50 p-4 transition-smooth hover:shadow-elevated cursor-pointer"
            >
              <div className="flex items-start gap-3">
                {/* Avatar */}
                <Avatar className="w-12 h-12 border-2 border-primary/20 shrink-0">
                  <AvatarImage src={conv.avatar} alt={conv.name} />
                  <AvatarFallback className="bg-gradient-primary text-white font-semibold">
                    {conv.name.charAt(0)}
                  </AvatarFallback>
                </Avatar>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  {/* Name & Time */}
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h3 className="font-semibold text-foreground truncate">
                      {conv.name}
                    </h3>
                    <span className="text-xs text-muted-foreground shrink-0">
                      {conv.time}
                    </span>
                  </div>

                  {/* Task Title */}
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-sm text-muted-foreground truncate">
                      {conv.taskTitle}
                    </span>
                    <Badge
                      variant="secondary"
                      className="text-xs rounded-full shrink-0"
                    >
                      {conv.status}
                    </Badge>
                  </div>

                  {/* Last Message */}
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm text-muted-foreground truncate">
                      {conv.lastMessage}
                    </p>
                    <div className="flex items-center gap-2 shrink-0">
                      {conv.unread > 0 && (
                        <div className="w-5 h-5 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center">
                          {conv.unread}
                        </div>
                      )}
                      <ChevronRight className="w-5 h-5 text-muted-foreground" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Empty State (hidden when there are messages) */}
        {conversations.length === 0 && (
          <div className="text-center py-16">
            <div className="text-6xl mb-4">💬</div>
            <h3 className="text-xl font-semibold text-foreground mb-2">
              No messages yet
            </h3>
            <p className="text-muted-foreground">
              Start a task to begin chatting with taskers
            </p>
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
