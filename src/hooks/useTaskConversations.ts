import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatName } from "@/lib/utils";
import { CACHE_TASK } from "@/lib/cacheConfig";
import { queryKeys } from "@/lib/queryKeys";

interface PublicProfile {
  user_id: string;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
}

interface AcceptedBid {
  id: string;
  task_id: string;
  tasker_id: string;
}

interface TaskConversation {
  task_id: string;
  task_title: string;
  last_message: string;
  last_message_time: string;
  unread_count: number;
  other_user_name: string;
  other_user_avatar: string | null;
  other_user_id: string | null;
  task_status: string;
}

export const useTaskConversations = () => {
  return useQuery({
    queryKey: queryKeys.messages.conversations(),
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Parallel fetch: Get user's tasks and bids simultaneously
      const [bidsAsTaskerResult, messageSummaryResult] = await Promise.all([
        // Get accepted bids where user is the tasker
        supabase
          .from("bids")
          .select("id, task_id, tasker_id")
          .eq("tasker_id", user.id)
          .eq("status", "accepted"),
        
        // Get recent message threads the user participated in
        supabase
          .from("messages")
          .select("thread_id")
          .eq("thread_type", "task")
          .eq("sender_id", user.id)
          .order("created_at", { ascending: false })
          .limit(50)
      ]);

      const bidsAsTasker = (bidsAsTaskerResult.data || []) as AcceptedBid[];
      const messageTaskIds = Array.from(new Set(messageSummaryResult.data?.map(m => m.thread_id) || []));

      // Build task query with all relevant task IDs
      const acceptedTaskIdsFromTaskerBids = bidsAsTasker.map(b => b.task_id);
      const allRelevantTaskIds = Array.from(new Set([...acceptedTaskIdsFromTaskerBids, ...messageTaskIds]));

      // Single query to get all relevant tasks
      const { data: tasks, error: tasksError } = await supabase
        .from("tasks")
        .select("id, title, status, client_id, accepted_bid_id")
        .or(`client_id.eq.${user.id}${allRelevantTaskIds.length > 0 ? `,id.in.(${allRelevantTaskIds.join(',')})` : ''}`)
        .order("updated_at", { ascending: false })
        .limit(50);

      if (tasksError) throw tasksError;
      if (!tasks || tasks.length === 0) return [];

      const taskIds = tasks.map(t => t.id);

      // Get accepted bids for tasks where user is the CLIENT (to find tasker info)
      // These are different from bidsAsTasker - we need bids on the client's tasks
      const clientTaskIds = tasks.filter(t => t.client_id === user.id && t.accepted_bid_id).map(t => t.accepted_bid_id);
      
      const [lastMessagesResult, clientBidsResult] = await Promise.all([
        // Get last messages
        supabase
          .from("messages")
          .select("body, created_at, sender_id, thread_id, read_at")
          .eq("thread_type", "task")
          .in("thread_id", taskIds)
          .order("created_at", { ascending: false })
          .limit(taskIds.length * 2),
        
        // Get accepted bids for client's tasks to find tasker info
        clientTaskIds.length > 0
          ? supabase
              .from("bids")
              .select("id, task_id, tasker_id")
              .in("id", clientTaskIds)
          : Promise.resolve({ data: [] })
      ]);

      const messages = lastMessagesResult.data || [];
      const clientBids = (clientBidsResult.data || []) as AcceptedBid[];

      // Combine all bids for lookup
      const allAcceptedBids = [...bidsAsTasker, ...clientBids];

      // Collect all unique user IDs we need profiles for
      const userIdsFromTasks = tasks.map(t => t.client_id);
      const userIdsFromBids = allAcceptedBids.map(b => b.tasker_id);
      const userIdsFromMessages = messages.map(m => m.sender_id);
      const allUserIds = Array.from(new Set([...userIdsFromTasks, ...userIdsFromBids, ...userIdsFromMessages]));

      // Use the secure function to get public profiles
      const { data: profiles } = allUserIds.length > 0
        ? await supabase.rpc("get_public_profiles", { profile_user_ids: allUserIds })
        : { data: [] };

      const profilesData = profiles || [];

      // Build efficient lookup maps
      const bidMap = new Map(allAcceptedBids.map(b => [b.task_id, b]));
      const profileMap = new Map<string, PublicProfile>(
        (profilesData as PublicProfile[]).map(p => [p.user_id, p])
      );
      
      // Group messages by task - only keep last message
      const lastMessageMap = new Map<string, typeof messages[0]>();
      const unreadCountMap = new Map<string, number>();
      
      messages.forEach(msg => {
        if (!lastMessageMap.has(msg.thread_id)) {
          lastMessageMap.set(msg.thread_id, msg);
        }
        // Count unread messages: messages not from current user that haven't been read yet
        if (msg.sender_id !== user.id && !msg.read_at) {
          unreadCountMap.set(msg.thread_id, (unreadCountMap.get(msg.thread_id) || 0) + 1);
        }
      });

      // Build conversations efficiently
      const conversations: TaskConversation[] = tasks
        .filter(task => lastMessageMap.has(task.id)) // Only include tasks with messages
        .map(task => {
          const lastMessage = lastMessageMap.get(task.id)!;
          const isClient = task.client_id === user.id;
          
          // Determine other user
          let otherUserId: string | undefined;
          if (isClient) {
            const bid = bidMap.get(task.id);
            otherUserId = bid?.tasker_id;
            // If no bid found, find from messages
            if (!otherUserId) {
              const otherMsg = messages.find(m => m.thread_id === task.id && m.sender_id !== user.id);
              otherUserId = otherMsg?.sender_id;
            }
          } else {
            otherUserId = task.client_id;
          }
          
          const otherUserProfile = otherUserId ? profileMap.get(otherUserId) : null;
          const otherUserName = otherUserProfile
            ? formatName(otherUserProfile.first_name, otherUserProfile.last_name)
            : "Unknown User";

          return {
            task_id: task.id,
            task_title: task.title,
            last_message: lastMessage.body,
            last_message_time: lastMessage.created_at,
            unread_count: Math.min(unreadCountMap.get(task.id) || 0, 99), // Cap at 99
            other_user_name: otherUserName,
            other_user_avatar: otherUserProfile?.avatar_url || null,
            other_user_id: otherUserId || null,
            task_status: task.status,
          };
        });

      // Sort by last message time
      conversations.sort((a, b) => 
        new Date(b.last_message_time).getTime() - new Date(a.last_message_time).getTime()
      );

      return conversations;
    },
    ...CACHE_TASK,
    refetchOnWindowFocus: false,
    refetchOnMount: true, // Refetch when stale - prevents empty state when cache expires
    retry: 2,
  });
};
