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

  // Check if message should be grouped with previous (same sender, within 1 minute)
  const shouldGroupWithPrevious = (current: any, previous: any) => {
    if (!previous) return false;
    if (current.sender_id !== previous.sender_id) return false;
    const currentTime = new Date(current.created_at).getTime();
    const prevTime = new Date(previous.created_at).getTime();
    return (currentTime - prevTime) < 60000; // Within 1 minute
  };

  // Check if message should be grouped with next
  const shouldGroupWithNext = (current: any, next: any) => {
    if (!next) return false;
    if (current.sender_id !== next.sender_id) return false;
    const currentTime = new Date(current.created_at).getTime();
    const nextTime = new Date(next.created_at).getTime();
    return (nextTime - currentTime) < 60000; // Within 1 minute
  };

  return (
    <div className="flex flex-col h-full w-full">
      {/* Header - WhatsApp style with avatar, name, and last seen */}
      {!hideHeader && (
        <div className="flex-shrink-0 bg-primary text-primary-foreground">
          <div className="flex items-center gap-3 p-2 md:p-3">
            {onBack && (
              <Button
                variant="ghost"
                size="icon"
                onClick={onBack}
                className="h-9 w-9 text-primary-foreground hover:bg-primary-foreground/10"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
            )}
            
            {/* Other user avatar and info */}
            <Avatar className="h-10 w-10 border-2 border-primary-foreground/20">
              <AvatarImage src={otherUser?.avatar_url || undefined} />
              <AvatarFallback className="bg-primary-foreground/20 text-primary-foreground text-sm">
                {getInitials(otherUser?.first_name, otherUser?.last_name)}
              </AvatarFallback>
            </Avatar>
            
            <div className="flex-1 min-w-0">
              <h2 className="font-semibold text-base truncate">
                {otherUser ? `${otherUser.first_name || ''} ${otherUser.last_name || ''}`.trim() || 'User' : taskTitle}
              </h2>
              <p className="text-xs text-primary-foreground/70">
                last seen today at {new Date().getHours()}:{String(new Date().getMinutes()).padStart(2, '0')}
              </p>
            </div>
            
            {/* View task icon button */}
            {taskDetails && threadType === 'task' && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate(`/task/${taskId}`)}
                className="h-9 w-9 border border-primary-foreground/40 bg-transparent text-primary-foreground hover:bg-primary-foreground/10"
              >
                <ExternalLink className="h-5 w-5" />
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 md:px-6 py-2 md:py-3 bg-muted/30">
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
          <div className="space-y-0.5 w-full pb-2">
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
              const nextMessage = index < messages.length - 1 ? messages[index + 1] : null;
              const showDateSeparator = !prevMessage || !isSameDay(messageDate, new Date(prevMessage.created_at));
              
              // Grouping logic
              const isGroupedWithPrev = shouldGroupWithPrevious(message, prevMessage) && !showDateSeparator;
              const isGroupedWithNext = shouldGroupWithNext(message, nextMessage);
              const isFirstInGroup = !isGroupedWithPrev;
              const isLastInGroup = !isGroupedWithNext;
              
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
              
              // Bubble colors - WhatsApp style
              const getBubbleColor = () => {
                if (threadType === 'escalation') {
                  if (isClient) return "bg-blue-500 text-white";
                  if (isTasker) return "bg-green-500 text-white";
                  return "bg-purple-500 text-white";
                }
                if (isOwn) return "bg-[hsl(142,70%,85%)] dark:bg-[hsl(142,50%,25%)] text-foreground";
                return "bg-card text-card-foreground";
              };
              
              // Tail color matching bubble
              const getTailColor = () => {
                if (threadType === 'escalation') {
                  if (isClient) return "border-l-blue-500";
                  if (isTasker) return "border-l-green-500";
                  return "border-l-purple-500";
                }
                if (isOwn) return "border-r-[hsl(142,70%,85%)] dark:border-r-[hsl(142,50%,25%)]";
                return "border-l-card";
              };
              
              // Get text color class for timestamp/read receipts
              const getMetaTextClasses = () => {
                if (threadType === 'escalation') return "text-white/70";
                return "text-muted-foreground/70";
              };

              return (
                <div key={message.id}>
                  {/* Date Separator */}
                  {showDateSeparator && (
                    <div className="flex items-center justify-center my-3">
                      <span className="inline-flex items-center text-[11px] leading-none bg-secondary/80 dark:bg-muted/60 text-secondary-foreground dark:text-muted-foreground px-3 py-1 rounded-lg shadow-sm">
                        {getDateSeparatorText(messageDate)}
                      </span>
                    </div>
                  )}
                  
                  <div 
                    className={`flex ${isOwn ? "justify-end" : "justify-start"} ${isGroupedWithPrev ? "mt-0.5" : "mt-2"}`}
                  >
                    <div className="relative max-w-[85%] md:max-w-[75%]">
                      {/* Message bubble with integrated tail like WhatsApp */}
                      <div
                        className={`
                          relative px-2.5 py-1.5 shadow-sm
                          ${getBubbleColor()}
                          ${isOwn 
                            ? (isFirstInGroup ? 'rounded-tl-lg rounded-bl-lg rounded-br-lg rounded-tr-none' : 'rounded-lg')
                            : (isFirstInGroup ? 'rounded-tr-lg rounded-br-lg rounded-bl-lg rounded-tl-none' : 'rounded-lg')
                          }
                        `}
                      >
                        {/* WhatsApp-style tail using SVG - only on first message of group */}
                        {isFirstInGroup && (
                          <svg
                            className={`absolute top-0 w-2.5 h-3 ${isOwn ? '-right-2.5' : '-left-2.5'}`}
                            viewBox="0 0 10 12"
                            preserveAspectRatio="none"
                            style={{
                              fill: isOwn 
                                ? 'hsl(142, 70%, 85%)' 
                                : (threadType === 'escalation' 
                                  ? (isClient ? 'rgb(59, 130, 246)' : isTasker ? 'rgb(34, 197, 94)' : 'rgb(168, 85, 247)')
                                  : 'hsl(var(--card))'),
                            }}
                          >
                            {isOwn ? (
                              <path d="M0 0 L0 12 C3 9 7 4 10 0 Z" />
                            ) : (
                              <path d="M10 0 L10 12 C7 9 3 4 0 0 Z" />
                            )}
                          </svg>
                        )}
                        {/* Role badge for escalation - only on first of group */}
                        {threadType === 'escalation' && isFirstInGroup && (
                          <div className={`text-[10px] font-semibold mb-0.5 ${
                            isClient ? 'text-blue-200' : isTasker ? 'text-green-200' : 'text-purple-200'
                          }`}>
                            {isClient ? 'Client' : isTasker ? 'Tasker' : 'Support'}
                          </div>
                        )}
                        
                        {/* Attachments first (if any) */}
                        {message.attachments && message.attachments.length > 0 && (
                          <div className="mb-1">
                            <MessageAttachments attachments={message.attachments} />
                          </div>
                        )}
                        
                        {/* Message text with inline timestamp */}
                        <div className="flex flex-wrap items-end gap-x-2">
                          <p className="text-sm whitespace-pre-wrap break-words inline">
                            {message.body !== "Shared attachments" && message.body}
                          </p>
                          {/* Timestamp and read receipt - inline with text */}
                          <span className={`inline-flex items-center gap-0.5 text-[10px] ml-auto whitespace-nowrap ${getMetaTextClasses()}`}>
                            {formatMessageTime(messageDate)}
                            {isOwn && (
                              message.read_at ? (
                                <CheckCheck className="h-3.5 w-3.5 text-blue-400" />
                              ) : (
                                <Check className="h-3.5 w-3.5" />
                              )
                            )}
                          </span>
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
