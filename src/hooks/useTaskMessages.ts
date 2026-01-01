import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { CACHE_REALTIME } from "@/lib/cacheConfig";

interface Message {
  id: string;
  body: string;
  sender_id: string;
  thread_id: string;
  thread_type: string;
  attachments: string[] | null;
  created_at: string;
  read_at: string | null;
  sender?: {
    first_name: string | null;
    last_name: string | null;
    avatar_url: string | null;
  } | null;
}

export const useTaskMessages = (
  threadId: string | undefined,
  threadType: 'task' | 'escalation' = 'task'
) => {
  return useQuery({
    queryKey: ["task-messages", threadId, threadType],
    queryFn: async () => {
      if (!threadId) return [];

      // Fetch messages for the specified thread type
      const { data: messages, error } = await supabase
        .from("messages")
        .select("id, body, sender_id, thread_id, thread_type, attachments, created_at, read_at")
        .eq("thread_type", threadType)
        .eq("thread_id", threadId)
        .order("created_at", { ascending: true })
        .limit(500);

      if (error) throw error;
      if (!messages || messages.length === 0) return [];

      // Get unique sender IDs and fetch profiles
      const senderIds = [...new Set(messages.map(m => m.sender_id))];
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, first_name, last_name, avatar_url")
        .in("user_id", senderIds);

      const profileMap = new Map(profiles?.map(p => [p.user_id, p]) || []);

      return messages.map(msg => ({
        ...msg,
        sender: profileMap.get(msg.sender_id) || null
      })) as Message[];
    },
    enabled: !!threadId,
    ...CACHE_REALTIME,
    refetchOnWindowFocus: false,
    refetchOnMount: true,
    retry: 2,
  });
};
