import { useState, useEffect, useRef } from "react";
import { useTaskMessages } from "@/hooks/useTaskMessages";
import { useSendMessage } from "@/hooks/useSendMessage";
import { useMarkMessagesRead } from "@/hooks/useMarkMessagesRead";
import { useFileUpload } from "@/hooks/useFileUpload";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Send, ArrowLeft, MessageSquare, Check, CheckCheck, Paperclip, Loader2, MapPin, FileText } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatDistanceToNow } from "date-fns";
import { MessageSkeleton } from "@/components/messages/MessageSkeleton";
import { MessageAttachments } from "@/components/messages/MessageAttachments";
import { AttachmentPicker } from "@/components/messages/AttachmentPicker";
import { MessageReactions } from "@/components/messages/MessageReactions";
import { useRealtimeSubscription } from "@/hooks/useRealtimeSubscription";
import { useTypingIndicator } from "@/hooks/usePresence";
import { toast } from "sonner";

interface TaskMessageThreadProps {
  taskId: string;
  taskTitle: string;
  onBack?: () => void;
}

export const TaskMessageThread = ({ taskId, taskTitle, onBack }: TaskMessageThreadProps) => {
  const [messageText, setMessageText] = useState("");
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [attachmentPickerOpen, setAttachmentPickerOpen] = useState(false);
  const [pendingAttachments, setPendingAttachments] = useState<string[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout>();
  
  const { data: messages, isLoading } = useTaskMessages(taskId);
  const sendMessage = useSendMessage();
  const markMessagesRead = useMarkMessagesRead();
  const { uploadMultipleFiles, uploading } = useFileUpload();
  const { typingUsers, setTyping } = useTypingIndicator(taskId);

  // Real-time subscription for messages
  useRealtimeSubscription({
    table: 'messages',
    queryKeys: [['task-messages', taskId]],
    filter: `thread_id=eq.${taskId}`,
    enabled: true,
  });

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      setCurrentUserId(user?.id || null);
    });
  }, []);

  // Mark messages as read when thread is viewed
  useEffect(() => {
    if (taskId && !isLoading && messages && messages.length > 0) {
      // Small delay to ensure messages are visible before marking as read
      const timer = setTimeout(() => {
        markMessagesRead.mutate({ taskId });
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [taskId, isLoading, messages?.length]);

  useEffect(() => {
    // Scroll to bottom when messages change
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    return () => {
      try {
        if (typingTimeoutRef.current) {
          clearTimeout(typingTimeoutRef.current);
        }
        setTyping(false);
      } catch (error) {
        console.error("Error in cleanup:", error);
      }
    };
  }, [setTyping]);

  const handleAttachmentsSelected = async (
    files: File[],
    type: 'file' | 'location',
    locationData?: { lat: number; lng: number; address?: string }
  ) => {
    if (type === 'location' && locationData) {
      // Add location as a JSON string
      const locationAttachment = JSON.stringify({
        type: 'location',
        lat: locationData.lat,
        lng: locationData.lng,
        address: locationData.address
      });
      setPendingAttachments(prev => [...prev, locationAttachment]);
    } else if (files.length > 0) {
      // Upload files
      const urls = await uploadMultipleFiles(files, taskId);
      if (urls.length > 0) {
        setPendingAttachments(prev => [...prev, ...urls]);
      }
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageText.trim() && pendingAttachments.length === 0) return;

    const messageToSend = messageText.trim() || "Shared attachments";
    const attachments = [...pendingAttachments];
    
    setMessageText("");
    setPendingAttachments([]);
    
    try {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      setTyping(false);
    } catch (error) {
      console.error("Error clearing typing indicator:", error);
    }
    
    await sendMessage.mutateAsync({
      taskId,
      body: messageToSend,
      attachments: attachments.length > 0 ? attachments : undefined,
    });
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMessageText(e.target.value);
    
    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    
    // Set typing to true
    setTyping(true);
    
    // Set timeout to clear typing after 2 seconds of inactivity
    typingTimeoutRef.current = setTimeout(() => {
      setTyping(false);
    }, 2000);
  };

  const getInitials = (firstName?: string | null, lastName?: string | null) => {
    if (!firstName && !lastName) return "U";
    return `${firstName?.charAt(0) || ""}${lastName?.charAt(0) || ""}`.toUpperCase();
  };

  return (
    <div className="flex flex-col h-full w-full">
      {/* Header */}
      <div className="flex-shrink-0 bg-primary backdrop-blur-sm border-b border-primary-foreground/20">
        <div className="flex items-center gap-2 md:gap-3 p-3 md:p-4">
          {onBack && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onBack}
              className="shrink-0 h-8 w-8 md:h-9 md:w-9 text-primary-foreground hover:bg-primary-foreground/10"
            >
              <ArrowLeft className="h-4 w-4 md:h-5 md:w-5" />
            </Button>
          )}
          <div className="flex-1 min-w-0">
            <h2 className="font-semibold text-sm md:text-base truncate text-primary-foreground">{taskTitle}</h2>
            <p className="text-xs text-primary-foreground/80">Task Conversation</p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-3 md:px-4 py-3 md:py-4 bg-muted/30">
        {isLoading && <MessageSkeleton />}
        
        {!isLoading && messages && messages.length === 0 && (
          <div className="flex items-center justify-center h-full">
            <div className="text-center text-muted-foreground py-8">
              <MessageSquare className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p className="font-medium">No messages yet</p>
              <p className="text-sm">Start the conversation!</p>
            </div>
          </div>
        )}
        
        {!isLoading && messages && messages.length > 0 && (
          <div className="space-y-3 md:space-y-4 w-full max-w-2xl mx-auto pb-2">
            {messages.map((message) => {
              const isOwn = message.sender_id === currentUserId;
              const senderName = message.sender
                ? `${message.sender.first_name || ""} ${message.sender.last_name || ""}`.trim()
                : "Unknown";

              return (
                <div
                  key={message.id}
                  className={`flex gap-2 ${isOwn ? "flex-row-reverse" : ""}`}
                >
                  <Avatar className="h-7 w-7 md:h-8 md:w-8 shrink-0">
                    <AvatarImage src={message.sender?.avatar_url || undefined} />
                    <AvatarFallback className="bg-primary/10 text-primary text-xs">
                      {getInitials(message.sender?.first_name, message.sender?.last_name)}
                    </AvatarFallback>
                  </Avatar>

                   <div className={`max-w-[75%] md:max-w-[70%] min-w-0 ${isOwn ? "flex flex-col items-end" : ""}`}>
                    <div className={`flex items-baseline gap-1.5 md:gap-2 mb-0.5 md:mb-1 ${isOwn ? "flex-row-reverse" : ""}`}>
                      <span className="text-xs font-medium text-foreground">
                        {isOwn ? "You" : senderName}
                      </span>
                      <span className="text-[10px] md:text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(message.created_at), { addSuffix: true }).replace('about ', '')}
                      </span>
                    </div>
                    <div
                      className={`inline-block rounded-2xl px-3 py-2 md:px-4 md:py-2.5 max-w-full ${
                        isOwn
                          ? "bg-primary text-primary-foreground rounded-tr-sm"
                          : "bg-card text-card-foreground rounded-tl-sm border border-border"
                      }`}
                    >
                      <div className="flex items-end justify-between gap-2 min-w-0">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm whitespace-pre-wrap break-words">{message.body}</p>
                          {message.attachments && message.attachments.length > 0 && (
                            <MessageAttachments attachments={message.attachments} />
                          )}
                        </div>
                        {isOwn && (
                          <div className="flex items-center shrink-0 self-end">
                            {message.read_at ? (
                              <CheckCheck className="h-3 w-3 text-primary-foreground/60" />
                            ) : (
                              <Check className="h-3 w-3 text-primary-foreground/40" />
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    {currentUserId && (
                      <MessageReactions 
                        messageId={message.id} 
                        currentUserId={currentUserId} 
                      />
                    )}
                   </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input */}
      <div className="flex-shrink-0 bg-background border-t border-border p-3 md:p-4">
        {typingUsers.size > 0 && Array.from(typingUsers).some(id => id !== currentUserId) && (
          <div className="text-xs text-muted-foreground mb-2 px-2">
            <span className="inline-flex gap-1 items-center">
              <span className="animate-bounce" style={{ animationDelay: '0ms' }}>●</span>
              <span className="animate-bounce" style={{ animationDelay: '150ms' }}>●</span>
              <span className="animate-bounce" style={{ animationDelay: '300ms' }}>●</span>
              <span className="ml-2">typing...</span>
            </span>
          </div>
        )}
        
        {/* Pending attachments preview */}
        {pendingAttachments.length > 0 && (
          <div className="mb-2 flex gap-2 flex-wrap">
            {pendingAttachments.map((att, idx) => (
              <div key={idx} className="relative w-16 h-16 rounded-lg bg-muted flex items-center justify-center">
                {att.startsWith('{') ? (
                  <MapPin className="h-6 w-6 text-primary" />
                ) : att.match(/\.(jpg|jpeg|png|webp|gif)(\?|$)/i) ? (
                  <img src={att} alt="" className="w-full h-full object-cover rounded-lg" />
                ) : (
                  <FileText className="h-6 w-6 text-muted-foreground" />
                )}
                <button
                  onClick={() => setPendingAttachments(prev => prev.filter((_, i) => i !== idx))}
                  className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleSendMessage} className="flex gap-2 w-full max-w-2xl mx-auto">
          <div className="relative flex-1">
            <Input
              value={messageText}
              onChange={handleInputChange}
              placeholder="Type your message..."
              className="flex-1 h-9 md:h-10 pr-20"
              autoComplete="off"
              disabled={uploading}
            />
            <div className="absolute right-1 top-1/2 -translate-y-1/2 flex gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7 md:h-8 md:w-8 shrink-0"
                onClick={() => setAttachmentPickerOpen(true)}
                disabled={uploading}
              >
                {uploading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Paperclip className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
          <Button
            type="submit"
            disabled={(!messageText.trim() && pendingAttachments.length === 0) || sendMessage.isPending || uploading}
            size="icon"
            className="h-9 w-9 md:h-10 md:w-10 shrink-0"
          >
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>

      <AttachmentPicker
        open={attachmentPickerOpen}
        onClose={() => setAttachmentPickerOpen(false)}
        onAttachmentsSelected={handleAttachmentsSelected}
      />
    </div>
  );
};
