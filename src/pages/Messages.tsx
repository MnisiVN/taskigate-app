import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useLocation, useSearchParams } from "react-router-dom";
import { BottomNav } from "@/components/BottomNav";
import { SidebarNav } from "@/components/layout/SidebarNav";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Search, MessageSquare, ChevronRight, Clock, Shield } from "lucide-react";
import { useTaskConversations } from "@/hooks/useTaskConversations";
import { TaskMessageThread } from "@/components/TaskMessageThread";
import { formatDistanceToNow } from "date-fns";
import { useRealtimeSubscription } from "@/hooks/useRealtimeSubscription";
import { ConversationItemSkeleton } from "@/components/messages/ConversationSkeleton";
import { MessagesPageSkeleton } from "@/components/skeletons/MessagesSkeleton";
import { usePresence } from "@/hooks/usePresence";

export default function Messages() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    data: conversations,
    isLoading
  } = useTaskConversations();
  const {
    onlineUsers
  } = usePresence();
  const [selectedConversation, setSelectedConversation] = useState<{
    id: string;
    title: string;
    threadType: 'task' | 'escalation';
    taskId: string;
  } | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterUnread, setFilterUnread] = useState(false);

  // Handle filter from URL params
  useEffect(() => {
    const filter = searchParams.get('filter');
    if (filter === 'unread') {
      setFilterUnread(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Handle navigation from notifications with selectedTaskId
  useEffect(() => {
    const state = location.state as { selectedTaskId?: string } | null;
    if (state?.selectedTaskId && conversations) {
      const conv = conversations.find(c => c.task_id === state.selectedTaskId || c.id === state.selectedTaskId);
      if (conv) {
        setSelectedConversation({ 
          id: conv.id, 
          title: conv.task_title, 
          threadType: conv.thread_type,
          taskId: conv.task_id 
        });
        window.history.replaceState({}, document.title);
      }
    }
  }, [location.state, conversations]);

  // Real-time subscription
  useRealtimeSubscription({
    table: 'messages',
    queryKeys: [['task-conversations'], ...(selectedConversation ? [['task-messages', selectedConversation.id, selectedConversation.threadType]] : [])],
    enabled: true
  });

  // Show full-page skeleton on initial load
  if (isLoading && !conversations) {
    return (
      <>
        <SidebarNav />
        <div className="lg:pl-64">
          <MessagesPageSkeleton />
        </div>
        <BottomNav />
      </>
    );
  }

  // Filter conversations by search and unread filter
  const filteredConversations = conversations?.filter(conv => {
    if (filterUnread && conv.unread_count === 0) return false;
    if (searchQuery) {
      return conv.other_user_name.toLowerCase().includes(searchQuery.toLowerCase()) || 
             conv.task_title.toLowerCase().includes(searchQuery.toLowerCase());
    }
    return true;
  });

  const unreadCount = conversations?.filter(c => c.unread_count > 0).length || 0;

  // Shared Header Component
  const MessagesHeader = () => (
    <div className="bg-primary-solid px-4 py-3 flex items-center justify-between border-b border-border/50 shrink-0">
      <div className="flex items-center gap-3">
        <div>
          <div className="text-lg font-bold text-primary-foreground">Messages</div>
          <div className="text-xs text-primary-foreground/80">
            {filterUnread 
              ? `${filteredConversations?.length || 0} unread conversation${filteredConversations?.length !== 1 ? 's' : ''}`
              : `${conversations?.length || 0} conversation${conversations?.length !== 1 ? 's' : ''}`
            }
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button 
          onClick={() => setFilterUnread(!filterUnread)} 
          className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
            filterUnread 
              ? 'bg-primary-foreground text-primary' 
              : 'bg-background/10 backdrop-blur-sm border border-background/20 text-primary-foreground'
          }`}
        >
          {filterUnread ? `Unread (${unreadCount})` : 'All'}
        </button>
        <button onClick={() => setSearchQuery(searchQuery ? "" : " ")} className="p-2 rounded-xl bg-background/10 backdrop-blur-sm border border-background/20 active:scale-95 transition-transform">
          <Search className="w-5 h-5 text-primary-foreground" />
        </button>
      </div>
    </div>
  );

  // Conversation List Content (without header)
  const ConversationListContent = () => (
    <div className="flex-1 overflow-y-auto">
      {/* Search Bar (conditional) */}
      {searchQuery !== "" && (
        <div className="px-4 pt-3 pb-2 shrink-0">
          <input 
            type="text" 
            placeholder="Search conversations..." 
            value={searchQuery === " " ? "" : searchQuery} 
            onChange={e => setSearchQuery(e.target.value)} 
            className="w-full px-4 py-2 rounded-full bg-card border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary" 
            autoFocus 
          />
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="px-4 pt-4 space-y-1">
          {[1, 2, 3, 4].map(i => <ConversationItemSkeleton key={i} />)}
        </div>
      )}

      {/* Conversations List */}
      {!isLoading && filteredConversations && filteredConversations.length > 0 && (
        <div className="px-4 pt-4 space-y-2 pb-4">
          {filteredConversations.map(conv => {
            const isEscalation = conv.thread_type === 'escalation';
            const isOnline = !isEscalation && conv.other_user_id ? onlineUsers.has(conv.other_user_id) : false;
            const isSelected = selectedConversation?.id === conv.id;
            
            // For escalation, show "Support Chat" as the name
            const displayName = isEscalation ? "Support Chat" : conv.other_user_name;
            const displayInitials = isEscalation ? null : conv.other_user_name.split(" ").map(n => n[0]).join("");
            
            return (
              <button 
                key={conv.id} 
                onClick={() => setSelectedConversation({
                  id: conv.id,
                  title: conv.task_title,
                  threadType: conv.thread_type,
                  taskId: conv.task_id
                })}
                className={`w-full flex gap-3 p-3 rounded-2xl border transition-all active:scale-[0.98] ${
                  isSelected 
                    ? "bg-primary/10 border-primary/30 ring-2 ring-primary/20" 
                    : conv.unread_count > 0 
                      ? "bg-primary/5 border-primary/20 hover:border-primary/30" 
                      : "bg-card border-border hover:bg-accent/50"
                }`}
              >
                {/* Avatar with online indicator */}
                <div className="relative shrink-0">
                  {isEscalation ? (
                    <div className="h-12 w-12 rounded-full bg-purple-100 dark:bg-purple-900/50 border-2 border-background flex items-center justify-center">
                      <Shield className="h-6 w-6 text-purple-600 dark:text-purple-400" />
                    </div>
                  ) : (
                    <Avatar className="h-12 w-12 border-2 border-background">
                      <AvatarImage src={conv.other_user_avatar || undefined} />
                      <AvatarFallback className="bg-muted/20 text-muted-foreground font-semibold text-sm">
                        {displayInitials}
                      </AvatarFallback>
                    </Avatar>
                  )}
                  {!isEscalation && (
                    <div className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-background ${isOnline ? "bg-success" : "bg-muted"}`} />
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0 text-left">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h3 className="font-semibold text-foreground truncate flex items-center gap-1.5">
                      {displayName}
                      {isEscalation && (
                        <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300 border-purple-200 dark:border-purple-800">
                          Escalation
                        </Badge>
                      )}
                    </h3>
                    <span className="text-xs text-muted-foreground shrink-0 flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {formatDistanceToNow(new Date(conv.last_message_time), {
                        addSuffix: true
                      }).replace('about ', '')}
                    </span>
                  </div>
                  
                  <p className="text-xs text-muted-foreground truncate mb-1.5">
                    {conv.task_title}
                  </p>
                  
                  <div className="flex items-center gap-2">
                    <p className="text-sm text-foreground/70 truncate flex-1">
                      {conv.last_message}
                    </p>
                    {conv.unread_count > 0 && (
                      <Badge className="shrink-0 min-w-[20px] h-5 px-1.5 rounded-full bg-primary text-primary-foreground text-xs font-bold">
                        {conv.unread_count > 9 ? '9+' : conv.unread_count}
                      </Badge>
                    )}
                  </div>
                </div>

                <ChevronRight className="w-5 h-5 text-muted-foreground shrink-0 self-center lg:hidden" />
              </button>
            );
          })}
        </div>
      )}

      {/* Empty State */}
      {!isLoading && (!filteredConversations || filteredConversations.length === 0) && (
        <div className="px-4 pt-12 pb-8 flex flex-col items-center justify-center text-center">
          <div className="w-24 h-24 rounded-full gradient-primary/10 border border-primary/20 flex items-center justify-center mb-4">
            <MessageSquare className="w-12 h-12 text-primary" />
          </div>
          <h3 className="text-lg font-semibold mb-2">
            {searchQuery ? "No conversations found" : "No messages yet"}
          </h3>
          <p className="text-sm text-muted-foreground max-w-xs">
            {searchQuery ? "Try adjusting your search" : "Messages will appear here once a task is assigned"}
          </p>
        </div>
      )}
    </div>
  );

  // Mobile view - show full screen thread when selected
  if (selectedConversation) {
    return (
      <>
        {/* Mobile: Full screen thread */}
        <div className="lg:hidden fixed inset-0 z-50 bg-background">
          <TaskMessageThread 
            taskId={selectedConversation.id} 
            taskTitle={selectedConversation.title} 
            onBack={() => setSelectedConversation(null)}
            threadType={selectedConversation.threadType}
          />
        </div>

        {/* Desktop: Split view with shared header */}
        <div className="hidden lg:block">
          <SidebarNav />
          <div className="min-h-screen bg-background lg:pl-64 flex flex-col h-screen">
            {/* Shared header spanning both columns */}
            <MessagesHeader />
            
            {/* Split content area */}
            <div className="flex flex-1 min-h-0">
              {/* Left: Conversation List */}
              <div className="w-[380px] xl:w-[420px] border-r border-border flex-shrink-0 bg-background flex flex-col">
                <ConversationListContent />
              </div>
              
              {/* Right: Message Thread */}
              <div className="flex-1 flex flex-col">
                <TaskMessageThread 
                  taskId={selectedConversation.id} 
                  taskTitle={selectedConversation.title} 
                  onBack={() => setSelectedConversation(null)}
                  hideHeader
                  threadType={selectedConversation.threadType}
                />
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  // Default view - conversation list
  return (
    <>
      <SidebarNav />
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        className="min-h-screen pb-20 lg:pb-0 relative bg-background lg:pl-64"
      >
        {/* Mobile/Tablet: Single column with header */}
        <div className="lg:hidden flex flex-col">
          <MessagesHeader />
          <ConversationListContent />
        </div>

        {/* Desktop: Split view with shared header and placeholder */}
        <div className="hidden lg:flex flex-col h-screen">
          {/* Shared header spanning both columns */}
          <MessagesHeader />
          
          {/* Split content area */}
          <div className="flex flex-1 min-h-0">
            {/* Left: Conversation List */}
            <div className="w-[380px] xl:w-[420px] border-r border-border flex-shrink-0 bg-background flex flex-col">
              <ConversationListContent />
            </div>
            
            {/* Right: Empty state placeholder */}
            <div className="flex-1 flex flex-col items-center justify-center bg-muted/20">
              <div className="text-center">
                <div className="w-24 h-24 rounded-full bg-muted/50 border border-border flex items-center justify-center mx-auto mb-4">
                  <MessageSquare className="w-12 h-12 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">Select a conversation</h3>
                <p className="text-sm text-muted-foreground max-w-xs">
                  Choose a conversation from the list to start messaging
                </p>
              </div>
            </div>
          </div>
        </div>

        <BottomNav />
      </motion.div>
    </>
  );
}
