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
    <div className="flex flex-col h-screen bg-muted/30">
      {/* Header - Exact match to reference */}
      <div className="gradient-primary px-4 py-3 flex items-center gap-3 shrink-0">
        <button
          onClick={onBack}
          className="p-2 -ml-2 rounded-full hover:bg-background/10 active:bg-background/20 transition-colors"
        >
          <ArrowLeft className="w-6 h-6 text-primary-foreground" />
        </button>
        <div className="flex-1 min-w-0">
          <h2 className="text-[17px] font-medium text-primary-foreground truncate leading-tight">
            {taskTitle}
          </h2>
          <p className="text-[14px] text-primary-foreground/85 truncate leading-tight mt-0.5">
            Task Conversation
          </p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {isLoading && (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex gap-3">
                <Skeleton className="h-10 w-10 rounded-full shrink-0" />
                <div className="space-y-2 flex-1">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-16 w-48 rounded-2xl" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!isLoading && messages && messages.length === 0 && (
          <div className="flex items-center justify-center h-full">
            <div className="text-center bg-card rounded-2xl p-6 shadow-sm border border-border">
              <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
                <Send className="w-7 h-7 text-primary" />
              </div>
              <p className="text-sm font-medium text-foreground mb-1">No messages yet</p>
              <p className="text-xs text-muted-foreground">Start the conversation!</p>
            </div>
          </div>
        )}

        {!isLoading && messages && messages.map((msg, index) => {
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
              className="mb-5"
            >
              {/* Left-aligned message (other user) */}
              {!isOwn && (
                <div className="flex gap-3 items-start">
                  {/* Avatar - aligned to top */}
                  <Avatar className="h-10 w-10 shrink-0 mt-0.5">
                    <AvatarImage src={msg.sender?.avatar_url || undefined} />
                    <AvatarFallback className="bg-muted text-muted-foreground text-xs font-semibold">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  
                  <div className="flex-1 max-w-[75%]">
                    {/* Name and timestamp above bubble */}
                    <div className="flex items-center gap-2 mb-1.5 px-0.5">
                      <span className="text-[14px] font-medium text-foreground">
                        {senderName}
                      </span>
                      <span className="text-[12px] text-muted-foreground">
                        {formatDistanceToNow(new Date(msg.created_at), {
                          addSuffix: true,
                        }).replace('about ', '')}
                      </span>
                    </div>
                    
                    {/* Message bubble with tail - white/card background */}
                    <div className="relative inline-block bg-card border border-border rounded-2xl px-4 py-2.5 shadow-sm">
                      {/* Tail pointer on left */}
                      <div className="absolute -left-2 top-3 w-0 h-0 border-t-[10px] border-t-transparent border-r-[12px] border-r-card border-b-[10px] border-b-transparent" />
                      <div className="absolute -left-[9px] top-3 w-0 h-0 border-t-[10px] border-t-transparent border-r-[12px] border-r-border border-b-[10px] border-b-transparent" />
                      
                      <p className="text-[15px] text-foreground whitespace-pre-wrap break-words leading-[1.45]">
                        {msg.body}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Right-aligned message (current user) */}
              {isOwn && (
                <div className="flex gap-3 items-start justify-end">
                  <div className="flex-1 max-w-[75%] flex flex-col items-end">
                    {/* Timestamp and "You" above bubble */}
                    <div className="flex items-center gap-2 mb-1.5 px-0.5">
                      <span className="text-[12px] text-muted-foreground">
                        {formatDistanceToNow(new Date(msg.created_at), {
                          addSuffix: true,
                        }).replace('about ', '')}
                      </span>
                      <span className="text-[14px] font-medium text-foreground">
                        You
                      </span>
                    </div>
                    
                    {/* Message bubble with tail - colored background */}
                    <div className="relative inline-block gradient-primary text-primary-foreground rounded-2xl px-4 py-2.5 shadow-sm">
                      {/* Tail pointer on right */}
                      <div className="absolute -right-2 top-3 w-0 h-0 border-t-[10px] border-t-transparent border-l-[12px] border-l-[hsl(var(--primary))] border-b-[10px] border-b-transparent" />
                      
                      <p className="text-[15px] whitespace-pre-wrap break-words leading-[1.45]">
                        {msg.body}
                      </p>
                    </div>
                  </div>

                  {/* Avatar - aligned to top */}
                  <Avatar className="h-10 w-10 shrink-0 mt-0.5">
                    <AvatarImage src={msg.sender?.avatar_url || undefined} />
                    <AvatarFallback className="gradient-secondary text-secondary-foreground text-xs font-semibold">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                </div>
              )}
            </div>
          );
        })}

        {/* Typing indicator */}
        {otherTypingUsers.length > 0 && (
          <div className="flex gap-3 items-start mb-5">
            <div className="w-10 h-10 shrink-0" />
            <div className="flex gap-1.5 px-4 py-3 bg-card border border-border rounded-[18px] shadow-sm">
              <div className="w-2 h-2 rounded-full bg-muted-foreground/50 animate-bounce [animation-delay:-0.3s]" />
              <div className="w-2 h-2 rounded-full bg-muted-foreground/50 animate-bounce [animation-delay:-0.15s]" />
              <div className="w-2 h-2 rounded-full bg-muted-foreground/50 animate-bounce" />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area - Exact match to reference */}
      <div className="px-4 py-3 bg-card border-t border-border shrink-0">
        <div className="flex gap-2.5 items-center">
          <input
            ref={textareaRef as any}
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type your message..."
            className="flex-1 h-[48px] px-5 bg-background border border-input rounded-full text-[15px] text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
            disabled={isSending}
          />
          <Button
            onClick={handleSend}
            disabled={!message.trim() || isSending}
            size="icon"
            className={`h-[52px] w-[52px] rounded-full shrink-0 transition-all shadow-md ${
              message.trim() 
                ? "gradient-primary text-primary-foreground hover:shadow-lg" 
                : "bg-muted text-muted-foreground hover:bg-muted"
            }`}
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
