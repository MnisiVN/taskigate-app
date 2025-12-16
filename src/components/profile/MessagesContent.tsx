import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Clock, MessageSquare, ChevronRight } from "lucide-react";
import { useTaskConversations } from "@/hooks/useTaskConversations";
import { TaskMessageThread } from "@/components/TaskMessageThread";
import { formatDistanceToNow } from "date-fns";
import { useRealtimeSubscription } from "@/hooks/useRealtimeSubscription";
import { ConversationItemSkeleton } from "@/components/messages/ConversationSkeleton";

export const MessagesContent = () => {
  const { data: conversations, isLoading } = useTaskConversations();
  const [selectedTask, setSelectedTask] = useState<{
    id: string;
    title: string;
  } | null>(null);

  // Real-time subscription for messages
  useRealtimeSubscription({
    table: 'messages',
    queryKeys: [['task-conversations'], ...(selectedTask ? [['task-messages', selectedTask.id]] : [])],
    enabled: true,
  });

  if (selectedTask) {
    return (
      <div className="w-full h-[calc(100vh-200px)] flex flex-col">
        <TaskMessageThread
          taskId={selectedTask.id}
          taskTitle={selectedTask.title}
          onBack={() => setSelectedTask(null)}
        />
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="mb-4">
        <h1 className="text-3xl font-bold mb-1 text-foreground">Messages</h1>
        <p className="text-sm text-muted-foreground">
          {conversations?.length || 0} conversation{conversations?.length !== 1 ? 's' : ''}
        </p>
      </div>

      {isLoading && (
        <div className="space-y-1">
          {[1, 2, 3, 4].map((i) => (
            <ConversationItemSkeleton key={i} />
          ))}
        </div>
      )}

      {!isLoading && conversations && conversations.length > 0 && (
        <div className="space-y-2">
          {conversations.map((conv) => (
            <Card
              key={conv.task_id}
              className="p-4 hover:bg-accent/50 transition-colors cursor-pointer border-border"
              onClick={() =>
                setSelectedTask({
                  id: conv.task_id,
                  title: conv.task_title,
                })
              }
            >
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Avatar className="h-12 w-12 shrink-0">
                    <AvatarImage src={conv.other_user_avatar || undefined} />
                    <AvatarFallback className="bg-gradient-primary text-primary-foreground font-semibold text-sm">
                      {conv.other_user_name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")}
                    </AvatarFallback>
                  </Avatar>
                  {conv.unread_count > 0 && (
                    <div className="absolute -top-1 -right-1 h-5 w-5 bg-primary rounded-full flex items-center justify-center">
                      <span className="text-primary-foreground text-xs font-bold">
                        {conv.unread_count > 9 ? '9+' : conv.unread_count}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-0.5">
                    <h3 className="font-semibold text-foreground truncate">
                      {conv.other_user_name}
                    </h3>
                    <span className="text-xs text-muted-foreground shrink-0 flex items-center gap-0.5">
                      <Clock className="h-3 w-3" />
                      {formatDistanceToNow(new Date(conv.last_message_time), {
                        addSuffix: true,
                      }).replace('about ', '')}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground truncate mb-1">
                    {conv.task_title}
                  </p>
                  <p className="text-sm text-foreground/80 truncate">
                    {conv.last_message}
                  </p>
                </div>

                <ChevronRight className="h-5 w-5 text-muted-foreground shrink-0" />
              </div>
            </Card>
          ))}
        </div>
      )}

      {!isLoading && conversations?.length === 0 && (
        <Card className="p-12 text-center">
          <div className="flex flex-col items-center gap-4">
            <div className="p-4 rounded-full bg-muted">
              <MessageSquare className="h-8 w-8 text-muted-foreground" />
            </div>
            <div>
              <p className="text-muted-foreground mb-2">No conversations yet</p>
              <p className="text-sm text-muted-foreground">
                Messages will appear here once a task is assigned
              </p>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};
