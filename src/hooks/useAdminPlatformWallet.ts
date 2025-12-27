import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

interface PlatformWalletBalance {
  tokenId: string;
  balance: number;
  name: string;
  reference?: string;
}

interface PlatformTransaction {
  type: string;
  amount: number;
  status: string;
  reference: string;
  createdAt: string;
  updatedAt?: string;
  description?: string;
}

interface PaginatorInfo {
  currentPage: number;
  lastPage: number;
  total: number;
  perPage: number;
  hasMorePages: boolean;
}

interface PlatformWalletStatement {
  transactions: PlatformTransaction[];
  pagination: PaginatorInfo;
}

export function usePlatformWalletBalance() {
  return useQuery<PlatformWalletBalance>({
    queryKey: ['admin', 'platform-wallet', 'balance'],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke('get-platform-wallet-info', {
        body: null,
        headers: {},
      });

      // The function uses query params, so we need to call it with the action
      const response = await supabase.functions.invoke('get-platform-wallet-info?action=balance');

      if (response.error) {
        console.error('Error fetching platform wallet balance:', response.error);
        throw new Error(response.error.message || 'Failed to fetch platform wallet balance');
      }

      if (response.data?.error) {
        throw new Error(response.data.error);
      }

      return response.data as PlatformWalletBalance;
    },
    staleTime: 30 * 1000, // 30 seconds cache
    refetchInterval: 60 * 1000, // Refetch every minute
  });
}

export function usePlatformWalletStatement(limit: number = 20, page: number = 1) {
  return useQuery<PlatformWalletStatement>({
    queryKey: ['admin', 'platform-wallet', 'statement', limit, page],
    queryFn: async () => {
      const response = await supabase.functions.invoke(
        `get-platform-wallet-info?action=statement&limit=${limit}&page=${page}`
      );

      if (response.error) {
        console.error('Error fetching platform wallet statement:', response.error);
        throw new Error(response.error.message || 'Failed to fetch platform wallet statement');
      }

      if (response.data?.error) {
        throw new Error(response.data.error);
      }

      return response.data as PlatformWalletStatement;
    },
    staleTime: 30 * 1000, // 30 seconds cache
  });
}
