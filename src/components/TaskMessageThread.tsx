import { useState, useRef, useEffect } from "react";
import { ArrowLeft, Send, Loader2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useTaskMessages } from "@/hooks/useTaskMessages";
import { useSendMessage } from "@/hooks/useSendMessage";
import { useAuth } from "@/contexts/AuthContext";
import { formatDistanceToNow } from "date-fns";
import { useRealtimeSubscription } from "@/hooks/useRealtimeSubscription";
import { useTypingIndicator } from "@/hooks/usePresence";
import { Skeleton } from "@/components/ui/skeleton";

interface TaskMessageThreadProps {
  taskId: string;
  taskTitle: string;
  onBack: () => void;
}

export const TaskMessageThread = ({ taskId, taskTitle, onBack }: TaskMessageThreadProps) => {
  const { user } = useAuth();
  const [message, setMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  
  const { data: messages, isLoading } = useTaskMessages(taskId);
  const { mutate: sendMessage, isPending: isSending } = useSendMessage();
  const { typingUsers, setTyping } = useTypingIndicator(taskId);
  
  // Real-time updates
  useRealtimeSubscription({
    table: 'messages',
    queryKeys: [['task-messages', taskId]],
    filter: `thread_id=eq.${taskId}`,
    enabled: true,
  });

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Handle typing indicator
  useEffect(() => {
    if (message.trim()) {
      setTyping(true);
      const timer = setTimeout(() => setTyping(false), 3000);
      return () => {
        clearTimeout(timer);
        setTyping(false);
      };
    } else {
      setTyping(false);
    }
  }, [message, setTyping]);

  const handleSend = () => {
    if (!message.trim() || isSending) return;
    
    sendMessage({
      taskId,
      body: message.trim(),
    }, {
      onSuccess: () => {
        setMessage("");
        textareaRef.current?.focus();
      },
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Get unique typing users (excluding current user)
  const otherTypingUsers = Array.from(typingUsers).filter(id => id !== user?.id);

  return (
    <div className="flex flex-col h-screen bg-background">
      {/* Header */}
      <div className="gradient-primary px-4 py-3 flex items-center gap-3 border-b border-border/50 shrink-0">
        <button
          onClick={onBack}
          className="p-2 rounded-lg bg-background/10 backdrop-blur-sm border border-background/20 active:scale-95 transition-transform"
        >
          <ArrowLeft className="w-5 h-5 text-primary-foreground" />
        </button>
        <div className="flex-1 min-w-0">
          <h2 className="font-semibold text-primary-foreground truncate">{taskTitle}</h2>
          <p className="text-xs text-primary-foreground/80 truncate">
            {otherTypingUsers.length > 0 ? "Typing..." : "Tap to view task"}
          </p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {isLoading && (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex gap-2">
                <Skeleton className="h-8 w-8 rounded-full shrink-0" />
                <div className="space-y-2 flex-1">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-16 w-full max-w-md" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!isLoading && messages && messages.length === 0 && (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="w-16 h-16 rounded-full gradient-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-3">
                <Send className="w-8 h-8 text-primary" />
              </div>
              <p className="text-sm text-muted-foreground">No messages yet</p>
              <p className="text-xs text-muted-foreground mt-1">Send the first message!</p>
            </div>
          </div>
        )}

        {!isLoading && messages && messages.map((msg) => {
          const isOwn = msg.sender_id === user?.id;
          const senderName = msg.sender
            ? `${msg.sender.first_name || ""} ${msg.sender.last_name || ""}`.trim() || "Unknown"
            : "Unknown";
          const initials = senderName
            .split(" ")
            .map((n) => n[0])
            .join("");

          return (
            <div
              key={msg.id}
              className={`flex gap-2 ${isOwn ? "flex-row-reverse" : ""}`}
            >
              {!isOwn && (
                <Avatar className="h-8 w-8 shrink-0">
                  <AvatarImage src={msg.sender?.avatar_url || undefined} />
                  <AvatarFallback className="gradient-primary text-primary-foreground text-xs">
                    {initials}
                  </AvatarFallback>
                </Avatar>
              )}
              
              <div className={`flex-1 ${isOwn ? "flex justify-end" : ""}`}>
                <div
                  className={`inline-block max-w-[75%] rounded-2xl px-4 py-2.5 ${
                    isOwn
                      ? "gradient-primary text-primary-foreground"
                      : "bg-card border border-border"
                  }`}
                >
                  {!isOwn && (
                    <p className="text-xs font-semibold mb-1 opacity-80">
                      {senderName}
                    </p>
                  )}
                  <p className={`text-sm whitespace-pre-wrap break-words ${isOwn ? "text-primary-foreground" : "text-foreground"}`}>
                    {msg.body}
                  </p>
                  <p className={`text-xs mt-1 ${isOwn ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                    {formatDistanceToNow(new Date(msg.created_at), {
                      addSuffix: true,
                    }).replace('about ', '')}
                  </p>
                </div>
              </div>
            </div>
          );
        })}

        {/* Typing indicator */}
        {otherTypingUsers.length > 0 && (
          <div className="flex gap-2 items-center">
            <div className="flex gap-1 px-4 py-2.5 bg-card border border-border rounded-2xl">
              <div className="w-2 h-2 rounded-full bg-muted-foreground animate-bounce [animation-delay:-0.3s]" />
              <div className="w-2 h-2 rounded-full bg-muted-foreground animate-bounce [animation-delay:-0.15s]" />
              <div className="w-2 h-2 rounded-full bg-muted-foreground animate-bounce" />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="px-4 py-3 border-t border-border bg-background shrink-0">
        <div className="flex gap-2 items-end max-w-2xl mx-auto">
          <Textarea
            ref={textareaRef}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            className="min-h-[44px] max-h-32 resize-none bg-card border-border"
            rows={1}
            disabled={isSending}
          />
          <Button
            onClick={handleSend}
            disabled={!message.trim() || isSending}
            className="gradient-primary text-primary-foreground h-11 w-11 p-0 shrink-0"
          >
            {isSending ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Send className="h-5 w-5" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};
