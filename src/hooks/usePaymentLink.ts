import { useMutation } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export const usePaymentLink = () => {
  return useMutation({
    mutationFn: async (tradeSafeId: string) => {
      const { data, error } = await supabase.functions.invoke('get-checkout-link', {
        body: { tradeSafeId },
      });

      if (error) throw error;
      return { paymentUrl: data?.checkoutUrl };
    },
  });
};
