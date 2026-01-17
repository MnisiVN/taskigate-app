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
import { Send, ArrowLeft, MessageSquare, Check, CheckCheck, Paperclip, Loader2, MapPin, FileText, ExternalLink, Shield, AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatDistanceToNow, format, isToday, isYesterday, isSameDay } from "date-fns";
import { MessageSkeleton } from "@/components/messages/MessageSkeleton";
import { MessageAttachments } from "@/components/messages/MessageAttachments";
import { AttachmentPicker } from "@/components/messages/AttachmentPicker";
import { useRealtimeSubscription } from "@/hooks/useRealtimeSubscription";
import { useTypingIndicator } from "@/hooks/usePresence";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { isSafeImageUrl } from "@/lib/urlValidation";
import { getStatusConfig } from "@/lib/taskStatusUtils";

interface TaskMessageThreadProps {
  taskId: string;
  taskTitle: string;
  onBack?: () => void;
  hideHeader?: boolean;
  threadType?: 'task' | 'escalation';
}

export const TaskMessageThread = ({ taskId, taskTitle, onBack, hideHeader = false, threadType = 'task' }: TaskMessageThreadProps) => {
  const [messageText, setMessageText] = useState("");
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [attachmentPickerOpen, setAttachmentPickerOpen] = useState(false);
  const [pendingAttachments, setPendingAttachments] = useState<string[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout>();
  const navigate = useNavigate();
  
  const { data: messages, isLoading } = useTaskMessages(taskId, threadType);
  const sendMessage = useSendMessage();
  const markMessagesRead = useMarkMessagesRead();
  const { uploadMultipleFiles, uploading } = useFileUpload();
  const { typingUsers, setTyping } = useTypingIndicator(taskId);

  // For escalation threads, taskId is actually the amendment ID - we need to get the real task
  const { data: escalationData } = useQuery({
    queryKey: ['escalation-task-info', taskId],
    queryFn: async () => {
      const { data: amendment, error } = await supabase
        .from('amendments')
        .select('task_id')
        .eq('id', taskId)
        .single();
      
      if (error) return null;
      return amendment;
    },
    enabled: threadType === 'escalation',
  });

  // Determine the actual task ID to use
  const realTaskId = threadType === 'escalation' ? escalationData?.task_id : taskId;

  // Fetch task details for header
  const { data: taskDetails, isLoading: isLoadingTaskDetails } = useQuery({
    queryKey: ['task-details-header', realTaskId],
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
        .eq('id', realTaskId)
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
    enabled: !!realTaskId,
  });

  // Real-time subscription for messages
  useRealtimeSubscription({
    table: 'messages',
    queryKeys: [['task-messages', taskId, threadType]],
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
        markMessagesRead.mutate({ threadId: taskId, threadType });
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
      threadId: taskId,
      body: messageToSend,
      attachments: attachments.length > 0 ? attachments : undefined,
      threadType,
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
    const config = getStatusConfig(status);
    return { label: config.label, color: config.textColorClass };
  };

  const isTaskOwner = taskDetails?.client_id === currentUserId;
  const acceptedBid = taskDetails?.bids?.find((b: any) => b.id === taskDetails.accepted_bid_id);
  const clientProfile = Array.isArray(taskDetails?.profiles) ? taskDetails.profiles[0] : taskDetails?.profiles;
  const taskerProfile = acceptedBid?.profiles ? (Array.isArray(acceptedBid.profiles) ? acceptedBid.profiles[0] : acceptedBid.profiles) : null;
  const otherUser = isTaskOwner ? taskerProfile : clientProfile;

  return (
    <div className="flex flex-col h-full w-full">
      {/* Header - conditionally rendered */}
      {!hideHeader && (
        <div className="flex-shrink-0 bg-primary text-primary-foreground">
          <div className="flex items-center gap-2 md:gap-3 p-3 md:p-4">
            {onBack && (
              <Button
                variant="outline"
                size="icon"
                onClick={onBack}
                className="h-10 w-10 border-primary-foreground/30 bg-primary/20 text-primary-foreground hover:bg-primary/40"
              >
                <ArrowLeft className="h-6 w-6" />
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
                <p className="text-xs text-primary-foreground/70">Task Conversation</p>
                {taskDetails && (
                  <p className={`text-xs font-medium shrink-0 ${getStatusDisplay(taskDetails.status).color}`}>
                    {getStatusDisplay(taskDetails.status).label}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-3 md:px-4 lg:px-6 py-3 md:py-4 bg-muted/30">
        {/* Action Buttons - Only show for task threads */}
        {taskDetails && threadType === 'task' && (
          <div className="mb-3 md:mb-4">
            <Button 
              variant="outline" 
              size="sm" 
              className="text-xs h-9 rounded-full"
              onClick={() => navigate(`/task/${taskId}`)}
            >
              <ExternalLink className="h-3 w-3 mr-1.5" />
              View task
            </Button>
          </div>
        )}

        {/* Protection Notice - Only show for task threads */}
        {threadType === 'task' && (
          <div className="mb-3 md:mb-4 rounded-lg border border-border/50">
            <div className="flex items-start gap-2 p-3">
              <Shield className="h-3 w-3 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <p className="text-xs text-muted-foreground leading-relaxed">
                For your protection, keep communication and payments within the platform. Content may be moderated if it violates our{" "}
                <button className="text-primary hover:underline">Community Guidelines</button>.
              </p>
            </div>
          </div>
        )}
        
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
          <div className="space-y-3 md:space-y-4 w-full pb-2">
            {/* Legend for escalation threads */}
            {threadType === 'escalation' && (
              <div className="flex items-center gap-4 text-xs text-muted-foreground p-2 rounded-lg bg-muted/50 mb-2">
                <span>Participants:</span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-blue-500" /> Client
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-green-500" /> Tasker
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-purple-500" /> Support
                </span>
              </div>
            )}
            {messages.map((message, index) => {
              const isOwn = message.sender_id === currentUserId;
              const messageDate = new Date(message.created_at);
              const prevMessage = index > 0 ? messages[index - 1] : null;
              const showDateSeparator = !prevMessage || !isSameDay(messageDate, new Date(prevMessage.created_at));
              
              // Format date separator text
              const getDateSeparatorText = (date: Date) => {
                if (isToday(date)) return "Today";
                if (isYesterday(date)) return "Yesterday";
                return format(date, "d MMMM yyyy");
              };
              
              // Format time for inside bubble
              const formatMessageTime = (date: Date) => format(date, "HH:mm");
              
              // Determine role for escalation threads
              const isClient = threadType === 'escalation' && message.sender_id === taskDetails?.client_id;
              const isTasker = threadType === 'escalation' && message.sender_id === acceptedBid?.tasker_id;
              const isAdmin = threadType === 'escalation' && !isClient && !isTasker;
              
              // For admin messages, show "Support Team" instead of "Unknown"
              const senderName = message.sender
                ? `${message.sender.first_name || ""} ${message.sender.last_name || ""}`.trim()
                : (threadType === 'escalation' && isAdmin) ? "Support Team" : "Unknown";
              
              // Bubble colors for escalation threads - always based on ROLE, not isOwn
              const getBubbleClasses = () => {
                if (threadType === 'escalation') {
                  const roundedCorner = isOwn ? "rounded-tr-sm" : "rounded-tl-sm";
                  if (isClient) {
                    return `bg-blue-500 text-white ${roundedCorner}`;
                  }
                  if (isTasker) {
                    return `bg-green-500 text-white ${roundedCorner}`;
                  }
                  // Admin/Support
                  return `bg-purple-500 text-white ${roundedCorner}`;
                }
                // Non-escalation threads
                if (isOwn) {
                  return "bg-primary text-primary-foreground rounded-tr-sm";
                }
                return "bg-card text-card-foreground rounded-tl-sm border border-border";
              };
              
              // Get text color class for timestamp/read receipts based on bubble type
              const getMetaTextClasses = () => {
                if (threadType === 'escalation' || isOwn) {
                  return "text-white/70";
                }
                return "text-muted-foreground";
              };
              
              // Avatar colors based on role for escalation threads
              const avatarColorClasses = threadType === 'escalation'
                ? isClient 
                  ? "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200"
                  : isTasker 
                    ? "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200"
                    : "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-200"
                : "bg-primary/10 text-primary";

              return (
                <div key={message.id}>
                  {/* Date Separator */}
                  {showDateSeparator && (
                    <div className="flex items-center justify-center my-3">
                      <span className="inline-flex items-center text-[10px] leading-none bg-secondary dark:bg-muted/60 text-secondary-foreground dark:text-muted-foreground px-2 py-0.5 rounded-lg">
                        {getDateSeparatorText(messageDate)}
                      </span>
                    </div>
                  )}
                  
                  <div className={`flex gap-2 ${isOwn ? "flex-row-reverse" : ""}`}>
                    <Avatar className="h-7 w-7 md:h-8 md:w-8 shrink-0">
                      <AvatarImage src={message.sender?.avatar_url || undefined} />
                      <AvatarFallback className={`text-xs ${avatarColorClasses}`}>
                        {isAdmin && threadType === 'escalation' ? 'ST' : getInitials(message.sender?.first_name, message.sender?.last_name)}
                      </AvatarFallback>
                    </Avatar>

                    <div className={`max-w-[75%] md:max-w-[70%] min-w-0 ${isOwn ? "flex flex-col items-end" : ""}`}>
                      <div className={`flex items-baseline gap-1.5 md:gap-2 mb-0.5 md:mb-1 ${isOwn ? "flex-row-reverse" : ""}`}>
                        <span className="text-xs font-medium text-foreground">
                          {isOwn ? "You" : senderName}
                        </span>
                        {threadType === 'escalation' && !isOwn && (
                          <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
                            isClient ? 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200' :
                            isTasker ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200' :
                            'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-200'
                          }`}>
                            {isClient ? 'Client' : isTasker ? 'Tasker' : 'Support'}
                          </span>
                        )}
                      </div>
                      <div
                        className={`inline-block rounded-2xl px-3 py-1.5 md:px-4 md:py-2 max-w-full ${getBubbleClasses()}`}
                      >
                        <p className="text-sm whitespace-pre-wrap break-words">{message.body}</p>
                        {message.attachments && message.attachments.length > 0 && (
                          <MessageAttachments attachments={message.attachments} />
                        )}
                        {/* Timestamp and read receipt inside bubble */}
                        <div className={`flex items-center gap-1 justify-end mt-1 ${getMetaTextClasses()}`}>
                          <span className="text-[10px]">{formatMessageTime(messageDate)}</span>
                          {isOwn && (
                            message.read_at ? (
                              <CheckCheck className="h-3.5 w-3.5" />
                            ) : (
                              <Check className="h-3.5 w-3.5 opacity-60" />
                            )
                          )}
                        </div>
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

        <form onSubmit={handleSendMessage} className="flex items-center gap-2 w-full max-w-2xl mx-auto">
          <div className="relative flex-1 bg-card rounded-full border border-border">
            <Input
              value={messageText}
              onChange={handleInputChange}
              placeholder="Type your message..."
              className="flex-1 h-10 md:h-11 pl-4 pr-12 border-0 bg-transparent rounded-full focus-visible:ring-0 focus-visible:ring-offset-0"
              autoComplete="off"
              disabled={uploading}
            />
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7 md:h-8 md:w-8 shrink-0 rounded-full hover:bg-muted"
                onClick={() => setAttachmentPickerOpen(true)}
                disabled={uploading}
              >
                {uploading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Paperclip className="h-4 w-4 text-muted-foreground" />
                )}
              </Button>
            </div>
          </div>
          <Button
            type="submit"
            disabled={(!messageText.trim() && pendingAttachments.length === 0) || sendMessage.isPending || uploading}
            size="icon"
            className="h-10 w-10 md:h-11 md:w-11 shrink-0 rounded-full"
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
