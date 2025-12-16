import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";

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
    queryKey: ['badge', 'unread-messages', user?.id],
    queryFn: fetchUnreadCount,
    enabled: !!user,
    staleTime: 30 * 1000, // 30 seconds - messages need reasonable freshness
    gcTime: 2 * 60 * 1000, // 2 minutes
  });

  return unreadCount;
};
