import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useRef } from "react";

export const useEscrow = (taskId: string, enabled: boolean = true) => {
  const hasCheckedStatus = useRef(false);

  // Real-time updates are handled by parent components (MyTasks, TaskDetails)
  // No need for duplicate subscription here

  const query = useQuery({
    queryKey: ['escrow', taskId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('escrows')
        .select('id, status, amount, provider_ref, created_at, payer_id, payee_id')
        .eq('ref_id', taskId)
        .eq('ref_type', 'task')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      
      if (error) throw error;
      return data;
    },
    enabled,
    staleTime: 30000, // 30 seconds
  });

  // Check escrow status with TradeSafe on mount if status is pending_deposit
  useEffect(() => {
    if (enabled && query.data?.status === 'pending_deposit' && !hasCheckedStatus.current) {
      hasCheckedStatus.current = true;
      console.log('🔍 Checking escrow status with TradeSafe...');
      
      supabase.functions.invoke('check-escrow-status', {
        body: { taskId }
      }).then(({ data, error }) => {
        if (error) {
          console.error('❌ Failed to check escrow status:', error);
        } else if (data?.updated) {
          console.log('✅ Escrow status updated from TradeSafe');
          query.refetch();
        }
      });
    }
  }, [enabled, query.data?.status, taskId]);

  return query;
};
