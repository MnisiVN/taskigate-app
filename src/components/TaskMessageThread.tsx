import { useState, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTaskMessages } from "@/hooks/useTaskMessages";
import { useSendMessage } from "@/hooks/useSendMessage";
import { useMarkMessagesRead } from "@/hooks/useMarkMessagesRead";
import { useFileUpload } from "@/hooks/useFileUpload";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Send, ArrowLeft, MessageSquare, Check, CheckCheck, Paperclip, Loader2, MapPin, FileText, ExternalLink, Shield } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatDistanceToNow } from "date-fns";
import { MessageSkeleton } from "@/components/messages/MessageSkeleton";
import { MessageAttachments } from "@/components/messages/MessageAttachments";
import { AttachmentPicker } from "@/components/messages/AttachmentPicker";
import { useRealtimeSubscription } from "@/hooks/useRealtimeSubscription";
import { useTypingIndicator } from "@/hooks/usePresence";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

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
  const navigate = useNavigate();
  
  const { data: messages, isLoading } = useTaskMessages(taskId);
  const sendMessage = useSendMessage();
  const markMessagesRead = useMarkMessagesRead();
  const { uploadMultipleFiles, uploading } = useFileUpload();
  const { typingUsers, setTyping } = useTypingIndicator(taskId);

  // Fetch task details for header
  const { data: taskDetails, isLoading: isLoadingTaskDetails } = useQuery({
    queryKey: ['task-details-header', taskId],
    queryFn: async () => {
      const { data: task, error: taskError } = await supabase
        .from('tasks')
        .select(`
          id,
          title,
          budget,
          status,
          client_id,
          accepted_bid_id,
          profiles:client_id (
            first_name,
            last_name,
            avatar_url
          )
        `)
        .eq('id', taskId)
        .single();
      
      if (taskError) throw taskError;

      let result: any = { ...task, bids: [] };

      // If there's an accepted bid, fetch it separately
      if (task.accepted_bid_id) {
        const { data: bid, error: bidError } = await supabase
          .from('bids')
          .select(`
            id,
            tasker_id,
            amount,
            profiles:tasker_id (
              first_name,
              last_name,
              avatar_url
            )
          `)
          .eq('id', task.accepted_bid_id)
          .single();
        
        if (!bidError && bid) {
          result.bids = [bid];
        }
      }
      
      return result;
    },
    enabled: !!taskId,
  });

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

  const getStatusDisplay = (status: string) => {
    const statusMap: Record<string, { label: string; color: string }> = {
      open: { label: "Open", color: "text-foreground" },
      assigned: { label: "Assigned", color: "text-blue-600 dark:text-blue-400" },
      in_escrow: { label: "In Escrow", color: "text-orange-600 dark:text-orange-400" },
      in_progress: { label: "In Progress", color: "text-orange-600 dark:text-orange-400" },
      completion_requested: { label: "Review Pending", color: "text-orange-600 dark:text-orange-400" },
      awaiting_review: { label: "Awaiting Review", color: "text-orange-600 dark:text-orange-400" },
      completed: { label: "Completed", color: "text-green-600 dark:text-green-400" },
      amendment_requested: { label: "Amendment Requested", color: "text-orange-600 dark:text-orange-400" },
      disputed: { label: "Disputed", color: "text-red-600 dark:text-red-400" },
      cancelled: { label: "Cancelled", color: "text-red-600 dark:text-red-400" },
    };
    return statusMap[status] || { label: status, color: "text-muted-foreground" };
  };

  const isTaskOwner = taskDetails?.client_id === currentUserId;
  const acceptedBid = taskDetails?.bids?.find((b: any) => b.id === taskDetails.accepted_bid_id);
  const clientProfile = Array.isArray(taskDetails?.profiles) ? taskDetails.profiles[0] : taskDetails?.profiles;
  const taskerProfile = acceptedBid?.profiles ? (Array.isArray(acceptedBid.profiles) ? acceptedBid.profiles[0] : acceptedBid.profiles) : null;
  const otherUser = isTaskOwner ? taskerProfile : clientProfile;

  return (
    <div className="flex flex-col h-full w-full">
      {/* Header */}
      <div className="flex-shrink-0 bg-background border-b border-border">
        <div className="flex items-center gap-2 md:gap-3 p-3 md:p-4">
          {onBack && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onBack}
              className="shrink-0 h-8 w-8 md:h-9 md:w-9"
            >
              <ArrowLeft className="h-4 w-4 md:h-5 md:w-5" />
            </Button>
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-semibold text-sm md:text-base truncate">{taskTitle}</h2>
              {taskDetails && (
                <div className="font-bold text-sm md:text-base shrink-0">R{acceptedBid?.amount || taskDetails.budget}</div>
              )}
            </div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">Task Conversation</p>
              {taskDetails && (
                <p className={`text-xs font-medium shrink-0 ${getStatusDisplay(taskDetails.status).color}`}>
                  {getStatusDisplay(taskDetails.status).label}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Task Info Card */}
      {taskDetails && (
        <div className="flex-shrink-0 border-b border-border bg-card">
          <div className="p-3 md:p-4">
            <div className="flex items-start gap-3">
              {/* Avatar */}
              <Avatar className="h-10 w-10 md:h-12 md:w-12 shrink-0">
                <AvatarImage src={otherUser?.avatar_url || undefined} />
                <AvatarFallback className="bg-primary/10 text-primary text-sm">
                  {getInitials(otherUser?.first_name, otherUser?.last_name)}
                </AvatarFallback>
              </Avatar>

              {/* Task Info */}
              <div className="flex-1 min-w-0">
                <div className="mb-1">
                  <h3 className="font-semibold text-sm md:text-base truncate">{taskDetails.title}</h3>
                  <p className="text-xs text-muted-foreground">
                    {otherUser?.first_name} {otherUser?.last_name}
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2 mt-3">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="flex-1 text-xs h-8"
                    onClick={() => navigate(`/task/${taskId}`)}
                  >
                    <ExternalLink className="h-3 w-3 mr-1" />
                    View task
                  </Button>
                  {taskDetails.status === 'awaiting_review' && isTaskOwner && (
                    <Button 
                      size="sm" 
                      className="flex-1 text-xs h-8"
                      onClick={() => navigate(`/task/${taskId}`)}
                    >
                      Release payment
                    </Button>
                  )}
                </div>

                {/* Protection Notice */}
                <div className="flex items-start gap-2 mt-3 p-2 rounded-md bg-muted/50">
                  <Shield className="h-3 w-3 text-muted-foreground shrink-0 mt-0.5" />
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    For your protection, keep communication and payments within the platform. Content may be moderated if it violates our{" "}
                    <button className="text-primary hover:underline">Community Guidelines</button>.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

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
