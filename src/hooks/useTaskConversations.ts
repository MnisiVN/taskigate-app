import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatName } from "@/lib/utils";
import { CACHE_TASK } from "@/lib/cacheConfig";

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

export interface TaskConversation {
  id: string; // conversation ID (task_id or amendment_id)
  task_id: string;
  task_title: string;
  last_message: string;
  last_message_time: string;
  unread_count: number;
  other_user_name: string;
  other_user_avatar: string | null;
  other_user_id: string | null;
  task_status: string;
  thread_type: 'task' | 'escalation';
  is_escalation?: boolean;
}

export const useTaskConversations = () => {
  return useQuery({
    queryKey: ["task-conversations"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Parallel fetch: Get user's tasks, bids, and escalation threads simultaneously
      const [bidsAsTaskerResult, taskMessageSummaryResult, escalationMessageSummaryResult] = await Promise.all([
        // Get accepted bids where user is the tasker
        supabase
          .from("bids")
          .select("id, task_id, tasker_id")
          .eq("tasker_id", user.id)
          .eq("status", "accepted"),
        
        // Get recent task message threads the user participated in
        supabase
          .from("messages")
          .select("thread_id")
          .eq("thread_type", "task")
          .eq("sender_id", user.id)
          .order("created_at", { ascending: false })
          .limit(50),
        
        // Get escalation message threads the user participated in
        supabase
          .from("messages")
          .select("thread_id, created_at")
          .eq("thread_type", "escalation")
          .order("created_at", { ascending: false })
          .limit(50)
      ]);

      const bidsAsTasker = (bidsAsTaskerResult.data || []) as AcceptedBid[];
      const taskMessageThreadIds = Array.from(new Set(taskMessageSummaryResult.data?.map(m => m.thread_id) || []));
      const escalationThreadIds = Array.from(new Set(escalationMessageSummaryResult.data?.map(m => m.thread_id) || []));

      // Build task query with all relevant task IDs
      const acceptedTaskIdsFromTaskerBids = bidsAsTasker.map(b => b.task_id);
      const allRelevantTaskIds = Array.from(new Set([...acceptedTaskIdsFromTaskerBids, ...taskMessageThreadIds]));

      // Parallel fetch tasks and escalation amendments
      const [tasksResult, escalationAmendmentsResult] = await Promise.all([
        // Get all relevant tasks
        supabase
          .from("tasks")
          .select("id, title, status, client_id, accepted_bid_id")
          .or(`client_id.eq.${user.id}${allRelevantTaskIds.length > 0 ? `,id.in.(${allRelevantTaskIds.join(',')})` : ''}`)
          .order("updated_at", { ascending: false })
          .limit(50),
        
        // Get escalation amendments if there are escalation threads
        escalationThreadIds.length > 0
          ? supabase
              .from("amendments")
              .select(`
                id,
                task_id,
                status,
                tasks!inner (
                  id,
                  title,
                  client_id,
                  accepted_bid_id
                )
              `)
              .in("id", escalationThreadIds)
          : Promise.resolve({ data: [] })
      ]);

      const tasks = tasksResult.data || [];
      const escalationAmendments = escalationAmendmentsResult.data || [];

      if (tasks.length === 0 && escalationAmendments.length === 0) return [];

      const taskIds = tasks.map(t => t.id);
      const allThreadIds = [...taskIds, ...escalationThreadIds];

      // Get accepted bids for tasks where user is the CLIENT (to find tasker info)
      const clientTaskIds = tasks.filter(t => t.client_id === user.id && t.accepted_bid_id).map(t => t.accepted_bid_id);
      
      // Also get bids for escalation tasks
      const escalationTaskAcceptedBidIds = escalationAmendments
        .map((a: any) => a.tasks?.accepted_bid_id)
        .filter(Boolean);
      
      const allBidIds = [...new Set([...clientTaskIds, ...escalationTaskAcceptedBidIds])];

      const [taskMessagesResult, escalationMessagesResult, clientBidsResult] = await Promise.all([
        // Get last messages for task threads
        taskIds.length > 0
          ? supabase
              .from("messages")
              .select("body, created_at, sender_id, thread_id, read_at")
              .eq("thread_type", "task")
              .in("thread_id", taskIds)
              .order("created_at", { ascending: false })
              .limit(taskIds.length * 2)
          : Promise.resolve({ data: [] }),
        
        // Get last messages for escalation threads
        escalationThreadIds.length > 0
          ? supabase
              .from("messages")
              .select("body, created_at, sender_id, thread_id, read_at")
              .eq("thread_type", "escalation")
              .in("thread_id", escalationThreadIds)
              .order("created_at", { ascending: false })
              .limit(escalationThreadIds.length * 2)
          : Promise.resolve({ data: [] }),
        
        // Get accepted bids for client's tasks to find tasker info
        allBidIds.length > 0
          ? supabase
              .from("bids")
              .select("id, task_id, tasker_id")
              .in("id", allBidIds)
          : Promise.resolve({ data: [] })
      ]);

      const taskMessages = taskMessagesResult.data || [];
      const escalationMessages = escalationMessagesResult.data || [];
      const clientBids = (clientBidsResult.data || []) as AcceptedBid[];

      // Combine all bids for lookup
      const allAcceptedBids = [...bidsAsTasker, ...clientBids];

      // Collect all unique user IDs we need profiles for
      const userIdsFromTasks = tasks.map(t => t.client_id);
      const userIdsFromEscalations = escalationAmendments.map((a: any) => a.tasks?.client_id).filter(Boolean);
      const userIdsFromBids = allAcceptedBids.map(b => b.tasker_id);
      const userIdsFromMessages = [...taskMessages, ...escalationMessages].map(m => m.sender_id);
      const allUserIds = Array.from(new Set([...userIdsFromTasks, ...userIdsFromEscalations, ...userIdsFromBids, ...userIdsFromMessages]));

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
      
      // Group task messages by thread - only keep last message
      const taskLastMessageMap = new Map<string, typeof taskMessages[0]>();
      const taskUnreadCountMap = new Map<string, number>();
      
      taskMessages.forEach(msg => {
        if (!taskLastMessageMap.has(msg.thread_id)) {
          taskLastMessageMap.set(msg.thread_id, msg);
        }
        if (msg.sender_id !== user.id && !msg.read_at) {
          taskUnreadCountMap.set(msg.thread_id, (taskUnreadCountMap.get(msg.thread_id) || 0) + 1);
        }
      });

      // Group escalation messages by thread
      const escalationLastMessageMap = new Map<string, typeof escalationMessages[0]>();
      const escalationUnreadCountMap = new Map<string, number>();
      
      escalationMessages.forEach(msg => {
        if (!escalationLastMessageMap.has(msg.thread_id)) {
          escalationLastMessageMap.set(msg.thread_id, msg);
        }
        if (msg.sender_id !== user.id && !msg.read_at) {
          escalationUnreadCountMap.set(msg.thread_id, (escalationUnreadCountMap.get(msg.thread_id) || 0) + 1);
        }
      });

      // Build task conversations
      const taskConversations: TaskConversation[] = tasks
        .filter(task => taskLastMessageMap.has(task.id))
        .map(task => {
          const lastMessage = taskLastMessageMap.get(task.id)!;
          const isClient = task.client_id === user.id;
          
          let otherUserId: string | undefined;
          if (isClient) {
            const bid = bidMap.get(task.id);
            otherUserId = bid?.tasker_id;
            if (!otherUserId) {
              const otherMsg = taskMessages.find(m => m.thread_id === task.id && m.sender_id !== user.id);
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
            id: task.id,
            task_id: task.id,
            task_title: task.title,
            last_message: lastMessage.body,
            last_message_time: lastMessage.created_at,
            unread_count: Math.min(taskUnreadCountMap.get(task.id) || 0, 99),
            other_user_name: otherUserName,
            other_user_avatar: otherUserProfile?.avatar_url || null,
            other_user_id: otherUserId || null,
            task_status: task.status,
            thread_type: 'task' as const,
          };
        });

      // Build escalation conversations
      const escalationConversations: TaskConversation[] = escalationAmendments
        .filter((amendment: any) => escalationLastMessageMap.has(amendment.id))
        .map((amendment: any) => {
          const lastMessage = escalationLastMessageMap.get(amendment.id)!;
          const task = amendment.tasks;
          const isClient = task?.client_id === user.id;
          
          let otherUserId: string | undefined;
          if (isClient) {
            const bid = bidMap.get(task?.id);
            otherUserId = bid?.tasker_id;
          } else {
            otherUserId = task?.client_id;
          }
          
          const otherUserProfile = otherUserId ? profileMap.get(otherUserId) : null;
          const otherUserName = otherUserProfile
            ? formatName(otherUserProfile.first_name, otherUserProfile.last_name)
            : "Platform Support";

          return {
            id: amendment.id,
            task_id: task?.id || '',
            task_title: `🛡️ Escalation: ${task?.title || 'Unknown Task'}`,
            last_message: lastMessage.body,
            last_message_time: lastMessage.created_at,
            unread_count: Math.min(escalationUnreadCountMap.get(amendment.id) || 0, 99),
            other_user_name: otherUserName,
            other_user_avatar: otherUserProfile?.avatar_url || null,
            other_user_id: otherUserId || null,
            task_status: amendment.status,
            thread_type: 'escalation' as const,
            is_escalation: true,
          };
        });

      // Combine and sort by last message time
      const conversations = [...taskConversations, ...escalationConversations];
      conversations.sort((a, b) => 
        new Date(b.last_message_time).getTime() - new Date(a.last_message_time).getTime()
      );

      return conversations;
    },
    ...CACHE_TASK,
    refetchOnWindowFocus: false,
    refetchOnMount: true,
    retry: 2,
  });
};
