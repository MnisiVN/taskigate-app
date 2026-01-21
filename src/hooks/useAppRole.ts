import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

/**
 * Hook to check if the current user has app-level access (client OR tasker role).
 * Used for mode-aware access control on port 3001 (app mode).
 */
export const useAppRole = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['app-role', user?.id],
    queryFn: async () => {
      if (!user?.id) return false;
      
      // Check if user has client OR tasker role using the secure has_role RPC
      const [clientResult, taskerResult] = await Promise.all([
        supabase.rpc('has_role', { _user_id: user.id, _role: 'client' }),
        supabase.rpc('has_role', { _user_id: user.id, _role: 'tasker' })
      ]);
      
      if (clientResult.error) {
        console.error('Error checking client role:', clientResult.error);
      }
      if (taskerResult.error) {
        console.error('Error checking tasker role:', taskerResult.error);
      }
      
      return clientResult.data === true || taskerResult.data === true;
    },
    enabled: !!user?.id,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};
