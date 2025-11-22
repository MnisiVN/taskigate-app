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
    <div className="flex flex-col h-screen bg-[#f5f5f5]">
      {/* Clean Header */}
      <div className="bg-gradient-to-r from-[#e85d75] to-[#f57e8e] px-4 py-3.5 flex items-center gap-3 shrink-0 shadow-sm">
        <button
          onClick={onBack}
          className="p-1 rounded-full hover:bg-white/10 active:bg-white/20 transition-colors"
        >
          <ArrowLeft className="w-6 h-6 text-white" />
        </button>
        <div className="flex-1 min-w-0">
          <h2 className="font-medium text-[16px] text-white truncate leading-tight">{taskTitle}</h2>
          <p className="text-[13px] text-white/90 truncate mt-0.5">
            {otherTypingUsers.length > 0 ? "typing..." : "Task Conversation"}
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
            <div className="text-center bg-white rounded-2xl p-6 shadow-sm">
              <div className="w-14 h-14 rounded-full bg-[#e85d75]/10 flex items-center justify-center mx-auto mb-3">
                <Send className="w-7 h-7 text-[#e85d75]" />
              </div>
              <p className="text-sm font-medium text-gray-900 mb-1">No messages yet</p>
              <p className="text-xs text-gray-500">Start the conversation!</p>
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

          return (
            <div
              key={msg.id}
              className={`flex ${isOwn ? "justify-end" : "justify-start"} mb-4`}
            >
              <div className={`flex ${isOwn ? "flex-row-reverse" : "flex-row"} gap-2 max-w-[80%]`}>
                {/* Avatar */}
                <Avatar className="h-10 w-10 shrink-0 self-end">
                  <AvatarImage src={msg.sender?.avatar_url || undefined} />
                  <AvatarFallback className={`text-xs font-semibold ${
                    isOwn ? "bg-[#f8c7ce] text-[#e85d75]" : "bg-[#e0e0e0] text-gray-600"
                  }`}>
                    {initials}
                  </AvatarFallback>
                </Avatar>
                
                {/* Message container */}
                <div className={`flex flex-col ${isOwn ? "items-end" : "items-start"}`}>
                  {/* Sender name and timestamp */}
                  <div className={`flex items-center gap-2 mb-1 px-1 ${isOwn ? "flex-row-reverse" : "flex-row"}`}>
                    <span className="text-[13px] font-medium text-gray-900">
                      {isOwn ? "You" : senderName}
                    </span>
                    <span className="text-[11px] text-gray-500">
                      {formatDistanceToNow(new Date(msg.created_at), {
                        addSuffix: true,
                      }).replace('about ', '')}
                    </span>
                  </div>
                  
                  {/* Message bubble */}
                  <div
                    className={`rounded-[20px] px-4 py-2.5 shadow-sm ${
                      isOwn
                        ? "bg-gradient-to-br from-[#e85d75] to-[#f57e8e] text-white"
                        : "bg-white text-gray-900"
                    }`}
                  >
                    <p className="text-[15px] whitespace-pre-wrap break-words leading-relaxed">
                      {msg.body}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {/* Typing indicator */}
        {otherTypingUsers.length > 0 && (
          <div className="flex gap-2 mb-4">
            <div className="w-10 h-10 shrink-0" />
            <div className="flex gap-1.5 px-4 py-3 bg-white rounded-[20px] shadow-sm">
              <div className="w-2 h-2 rounded-full bg-gray-400 animate-bounce [animation-delay:-0.3s]" />
              <div className="w-2 h-2 rounded-full bg-gray-400 animate-bounce [animation-delay:-0.15s]" />
              <div className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Clean Input Area */}
      <div className="px-4 py-3 bg-white border-t border-gray-200 shrink-0">
        <div className="flex gap-3 items-center max-w-2xl mx-auto">
          <input
            ref={textareaRef as any}
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type your message..."
            className="flex-1 h-12 px-5 bg-white border border-gray-300 rounded-full text-[15px] text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#e85d75] focus:ring-1 focus:ring-[#e85d75] transition-all"
            disabled={isSending}
          />
          <Button
            onClick={handleSend}
            disabled={!message.trim() || isSending}
            size="icon"
            className={`h-14 w-14 rounded-full shrink-0 transition-all shadow-lg ${
              message.trim() 
                ? "bg-gradient-to-br from-[#e85d75] to-[#f57e8e] hover:shadow-xl" 
                : "bg-gray-300"
            }`}
          >
            {isSending ? (
              <Loader2 className="h-6 w-6 animate-spin text-white" />
            ) : (
              <Send className="h-6 w-6 text-white" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};
