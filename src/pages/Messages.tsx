import { useState, useEffect } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { BottomNav } from "@/components/BottomNav";
import { SidebarNav } from "@/components/layout/SidebarNav";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Search, MessageSquare, ChevronRight, Clock, Loader2 } from "lucide-react";
import { useTaskConversations } from "@/hooks/useTaskConversations";
import { TaskMessageThread } from "@/components/TaskMessageThread";
import { formatDistanceToNow } from "date-fns";
import { useRealtimeSubscription } from "@/hooks/useRealtimeSubscription";
import { ConversationSkeleton } from "@/components/messages/ConversationSkeleton";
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
  const [selectedTask, setSelectedTask] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterUnread, setFilterUnread] = useState(false);

  // Handle filter from URL params
  useEffect(() => {
    const filter = searchParams.get('filter');
    if (filter === 'unread') {
      setFilterUnread(true);
      // Clear the filter param after applying
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Handle navigation from notifications with selectedTaskId
  useEffect(() => {
    const state = location.state as { selectedTaskId?: string } | null;
    if (state?.selectedTaskId && conversations) {
      const conv = conversations.find(c => c.task_id === state.selectedTaskId);
      if (conv) {
        setSelectedTask({ id: conv.task_id, title: conv.task_title });
        // Clear the state to prevent re-selecting on refresh
        window.history.replaceState({}, document.title);
      }
    }
  }, [location.state, conversations]);

  // Real-time subscription
  useRealtimeSubscription({
    table: 'messages',
    queryKeys: [['task-conversations'], ...(selectedTask ? [['task-messages', selectedTask.id]] : [])],
    enabled: true
  });

  // Show message thread if task selected
  if (selectedTask) {
    return <div className="fixed inset-0 z-50 bg-background">
        <TaskMessageThread taskId={selectedTask.id} taskTitle={selectedTask.title} onBack={() => setSelectedTask(null)} />
      </div>;
  }

  // Filter conversations by search and unread filter
  const filteredConversations = conversations?.filter(conv => {
    // Apply unread filter
    if (filterUnread && conv.unread_count === 0) return false;
    // Apply search filter
    if (searchQuery) {
      return conv.other_user_name.toLowerCase().includes(searchQuery.toLowerCase()) || 
             conv.task_title.toLowerCase().includes(searchQuery.toLowerCase());
    }
    return true;
  });

  const unreadCount = conversations?.filter(c => c.unread_count > 0).length || 0;

  return <>
      <SidebarNav />
      <div className="min-h-screen pb-20 lg:pb-6 relative bg-background lg:pl-64">
      {/* Top Navigation Bar */}
      <div className="bg-primary-solid px-4 py-3 flex items-center justify-between border-b border-border/50">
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
          {/* Unread filter toggle */}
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

      <main className="max-w-2xl mx-auto flex flex-col">
        {/* Search Bar (conditional) */}
        {searchQuery !== "" && <div className="px-4 pt-3 pb-2">
            <input type="text" placeholder="Search conversations..." value={searchQuery === " " ? "" : searchQuery} onChange={e => setSearchQuery(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-card border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary" autoFocus />
          </div>}

        {/* Loading State */}
        {isLoading && <div className="px-4 pt-4 space-y-3">
            {[1, 2, 3, 4].map(i => <ConversationSkeleton key={i} />)}
          </div>}

        {/* Conversations List */}
        {!isLoading && filteredConversations && filteredConversations.length > 0 && <div className="px-4 pt-4 space-y-2">
            {filteredConversations.map(conv => {
          const isOnline = conv.other_user_id ? onlineUsers.has(conv.other_user_id) : false;
          return <button key={conv.task_id} onClick={() => setSelectedTask({
            id: conv.task_id,
            title: conv.task_title
          })} className={`w-full flex gap-3 p-3 rounded-2xl border transition-all active:scale-[0.98] ${conv.unread_count > 0 ? "bg-primary/5 border-primary/20 hover:border-primary/30" : "bg-card border-border hover:bg-accent/50"}`}>
                  {/* Avatar with online indicator */}
                  <div className="relative shrink-0">
                    <Avatar className="h-12 w-12 border-2 border-background">
                      <AvatarImage src={conv.other_user_avatar || undefined} />
                      <AvatarFallback className="gradient-primary text-primary-foreground font-semibold text-sm">
                        {conv.other_user_name.split(" ").map(n => n[0]).join("")}
                      </AvatarFallback>
                    </Avatar>
                    <div className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-background ${isOnline ? "bg-success" : "bg-muted"}`} />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0 text-left">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <h3 className="font-semibold text-foreground truncate">
                        {conv.other_user_name}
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
                      {conv.unread_count > 0 && <Badge className="shrink-0 min-w-[20px] h-5 px-1.5 rounded-full bg-primary text-primary-foreground text-xs font-bold">
                          {conv.unread_count > 9 ? '9+' : conv.unread_count}
                        </Badge>}
                    </div>
                  </div>

                  <ChevronRight className="w-5 h-5 text-muted-foreground shrink-0 self-center" />
                </button>;
        })}
          </div>}

        {/* Empty State */}
        {!isLoading && (!filteredConversations || filteredConversations.length === 0) && <div className="px-4 pt-12 pb-8 flex flex-col items-center justify-center text-center">
            <div className="w-24 h-24 rounded-full gradient-primary/10 border border-primary/20 flex items-center justify-center mb-4">
              <MessageSquare className="w-12 h-12 text-primary" />
            </div>
            <h3 className="text-lg font-semibold mb-2">
              {searchQuery ? "No conversations found" : "No messages yet"}
            </h3>
            <p className="text-sm text-muted-foreground max-w-xs">
              {searchQuery ? "Try adjusting your search" : "Messages will appear here once a task is assigned"}
            </p>
          </div>}
      </main>

      <BottomNav />
    </div>
  </>;
}