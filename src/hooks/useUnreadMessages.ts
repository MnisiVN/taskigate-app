import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { CACHE_REALTIME_SHORT } from "@/lib/cacheConfig";
import { queryKeys } from "@/lib/queryKeys";

export const useUnreadMessages = (): number => {
  const { user } = useAuth();

  const fetchUnreadCount = async (): Promise<number> => {
    if (!user) return 0;
    try {
      // @ts-ignore - Supabase type inference issue
      const result = await supabase
        .from('messages')
        .select('id', { count: 'exact', head: true })
        .eq('receiver_id', user.id)
        .eq('read', false);

      if (!result.error) {
        return result.count || 0;
      }
    } catch (error) {
      console.error('Error fetching unread messages:', error);
    }
    return 0;
  };

  const { data: unreadCount = 0 } = useQuery({
    queryKey: queryKeys.messages.badgeUnread(user?.id || ''),
    queryFn: fetchUnreadCount,
    enabled: !!user,
    ...CACHE_REALTIME_SHORT,
  });

  return unreadCount;
};
