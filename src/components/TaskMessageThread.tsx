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
    <div className="flex flex-col h-screen bg-[hsl(var(--muted)/0.3)]">
      {/* WhatsApp-style Header */}
      <div className="bg-[hsl(var(--primary))] px-3 py-2.5 flex items-center gap-3 shrink-0 shadow-sm">
        <button
          onClick={onBack}
          className="p-1.5 rounded-full hover:bg-background/10 active:bg-background/20 transition-colors"
        >
          <ArrowLeft className="w-6 h-6 text-primary-foreground" />
        </button>
        <div className="flex-1 min-w-0">
          <h2 className="font-medium text-[15px] text-primary-foreground truncate">{taskTitle}</h2>
          <p className="text-[13px] text-primary-foreground/80 truncate">
            {otherTypingUsers.length > 0 ? "typing..." : "Click to view task"}
          </p>
        </div>
      </div>

      {/* Messages - WhatsApp style background pattern */}
      <div 
        className="flex-1 overflow-y-auto px-3 py-3 space-y-1"
        style={{
          backgroundImage: `repeating-linear-gradient(
            45deg,
            hsl(var(--muted)/0.15) 0px,
            hsl(var(--muted)/0.15) 10px,
            transparent 10px,
            transparent 20px
          )`
        }}
      >
        {isLoading && (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex gap-2">
                <Skeleton className="h-8 w-8 rounded-full shrink-0" />
                <div className="space-y-2 flex-1">
                  <Skeleton className="h-12 w-48 rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!isLoading && messages && messages.length === 0 && (
          <div className="flex items-center justify-center h-full">
            <div className="text-center bg-background/80 backdrop-blur-sm rounded-2xl p-6 shadow-sm">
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
          
          // Check if this message is from the same sender as previous
          const prevMsg = index > 0 ? messages[index - 1] : null;
          const isSameSender = prevMsg && prevMsg.sender_id === msg.sender_id;
          const showAvatar = !isOwn && !isSameSender;

          return (
            <div
              key={msg.id}
              className={`flex gap-1.5 ${isOwn ? "justify-end" : "justify-start"} ${
                isSameSender ? "mt-0.5" : "mt-2"
              }`}
            >
              {/* Avatar for other users */}
              {!isOwn && (
                <div className="w-8 h-8 shrink-0">
                  {showAvatar && (
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={msg.sender?.avatar_url || undefined} />
                      <AvatarFallback className="bg-primary/10 text-primary text-xs font-medium">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                  )}
                </div>
              )}
              
              {/* Message bubble - WhatsApp style */}
              <div
                className={`relative max-w-[75%] ${
                  isOwn
                    ? "bg-[hsl(var(--primary)/0.15)] rounded-tl-xl rounded-tr-xl rounded-bl-xl rounded-br-sm"
                    : "bg-background rounded-tl-sm rounded-tr-xl rounded-bl-xl rounded-br-xl"
                } px-3 py-2 shadow-sm`}
              >
                {/* Sender name for group context */}
                {!isOwn && !isSameSender && (
                  <p className="text-[13px] font-semibold text-primary mb-0.5">
                    {senderName}
                  </p>
                )}
                
                {/* Message text */}
                <div className="flex items-end gap-2">
                  <p className="text-[15px] text-foreground whitespace-pre-wrap break-words leading-[1.4]">
                    {msg.body}
                  </p>
                  
                  {/* Timestamp inside bubble - WhatsApp style */}
                  <span className={`text-[11px] text-muted-foreground/70 shrink-0 self-end pb-0.5`}>
                    {new Date(msg.created_at).toLocaleTimeString('en-US', {
                      hour: 'numeric',
                      minute: '2-digit',
                      hour12: true
                    })}
                  </span>
                </div>
              </div>
            </div>
          );
        })}

        {/* Typing indicator - WhatsApp style */}
        {otherTypingUsers.length > 0 && (
          <div className="flex gap-1.5 mt-2">
            <div className="w-8 h-8 shrink-0" />
            <div className="flex gap-1.5 px-3 py-2.5 bg-background rounded-tl-sm rounded-tr-xl rounded-bl-xl rounded-br-xl shadow-sm">
              <div className="w-2 h-2 rounded-full bg-muted-foreground/50 animate-bounce [animation-delay:-0.3s]" />
              <div className="w-2 h-2 rounded-full bg-muted-foreground/50 animate-bounce [animation-delay:-0.15s]" />
              <div className="w-2 h-2 rounded-full bg-muted-foreground/50 animate-bounce" />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* WhatsApp-style Input */}
      <div className="px-3 py-2.5 bg-background border-t border-border shrink-0">
        <div className="flex gap-2 items-end max-w-2xl mx-auto">
          <Textarea
            ref={textareaRef}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Message"
            className="min-h-[42px] max-h-32 resize-none bg-muted/50 border-0 rounded-3xl px-4 py-2.5 text-[15px] focus-visible:ring-1 focus-visible:ring-primary"
            rows={1}
            disabled={isSending}
          />
          <Button
            onClick={handleSend}
            disabled={!message.trim() || isSending}
            size="icon"
            className={`h-[42px] w-[42px] rounded-full shrink-0 transition-all ${
              message.trim() 
                ? "bg-primary hover:bg-primary/90 text-primary-foreground" 
                : "bg-muted text-muted-foreground"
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
