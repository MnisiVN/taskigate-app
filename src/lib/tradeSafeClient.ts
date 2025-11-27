import { supabase } from '@/integrations/supabase/client';

export interface TokenData {
  id: string;
  balance: number;
  name?: string;
  reference?: string;
  settings?: any;
  bankAccount?: {
    name: string;
    accountNumber: string;
  };
}

export interface TokenSettings {
  // Add token settings fields
}

export interface BankAccount {
  id?: string;
  name?: string;
  accountNumber: string;
  accountType?: string;
  bankName?: string;
  bank?: string;
  branchCode?: string;
}

export interface StatementEntry {
  id: string;
  type: string;
  amount: number;
  date: string;
  description: string;
  createdAt?: string;
  status?: string;
  reference?: string;
}

export const tradeSafeClient = {
  getToken: async (tokenId: string): Promise<TokenData | null> => {
    try {
      const query = `
        query GetToken($id: ID!) {
          token(id: $id) {
            id
            name
            balance
            reference
            settings {
              payout {
                interval
                refund
              }
            }
            bankAccount {
              accountNumber
              accountType
              bank
            }
          }
        }
      `;

      const { data, error } = await supabase.functions.invoke('tradesafe-query', {
        body: { query, variables: { id: tokenId } }
      });

      if (error) throw error;
      return data?.token || null;
    } catch (error) {
      console.error('Error fetching token:', error);
      return null;
    }
  },

  updateSettings: async (tokenId: string, settings: any) => {
    try {
      const mutation = `
        mutation UpdateTokenSettings($id: ID!, $input: TokenUpdateInput!) {
          tokenUpdate(id: $id, input: $input) {
            id
            settings {
              payout {
                interval
                refund
              }
            }
          }
        }
      `;

      const { data, error } = await supabase.functions.invoke('tradesafe-query', {
        body: { query: mutation, variables: { id: tokenId, input: { settings } } }
      });

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error updating settings:', error);
      throw error;
    }
  },

  addBankAccount: async (tokenId: string, account: BankAccount) => {
    try {
      const mutation = `
        mutation AddBankAccount($id: ID!, $input: TokenUpdateInput!) {
          tokenUpdate(id: $id, input: $input) {
            id
            bankAccount {
              accountNumber
              accountType
              bank
            }
          }
        }
      `;

      const bankAccountInput = {
        accountNumber: account.accountNumber,
        accountType: account.accountType || 'CHEQUE',
        bank: account.bank || account.bankName
      };

      const { data, error } = await supabase.functions.invoke('tradesafe-query', {
        body: { query: mutation, variables: { id: tokenId, input: { bankAccount: bankAccountInput } } }
      });

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error adding bank account:', error);
      throw error;
    }
  },

  getStatement: async (tokenId: string, limit?: number | string, page?: number | string): Promise<StatementEntry[]> => {
    try {
      const query = `
        query GetTokenStatement($id: ID!, $first: Int, $page: Int) {
          tokenStatement(id: $id, first: $first, page: $page) {
            data {
              type
              amount
              status
              reference
              createdAt
              updatedAt
            }
          }
        }
      `;

      const variables: any = { id: tokenId };
      if (limit) variables.first = typeof limit === 'string' ? parseInt(limit) : limit;
      if (page) variables.page = typeof page === 'string' ? parseInt(page) : page;

      const { data, error } = await supabase.functions.invoke('tradesafe-query', {
        body: { query, variables }
      });

      if (error) throw error;
      
      // Map the response to match StatementEntry interface
      const entries = data?.tokenStatement?.data || [];
      return entries.map((entry: any) => ({
        id: entry.reference || `${entry.type}-${entry.createdAt}`,
        type: entry.type,
        amount: entry.amount,
        date: entry.createdAt,
        description: entry.reference,
        createdAt: entry.createdAt,
        status: entry.status,
        reference: entry.reference
      }));
    } catch (error) {
      console.error('Error fetching statement:', error);
      return [];
    }
  },

  withdraw: async (tokenId: string, amount: number, useRTC: boolean = false) => {
    try {
      const mutation = `
        mutation WithdrawFunds($id: ID!, $value: Float!, $rtc: Boolean) {
          tokenAccountWithdraw(id: $id, value: $value, rtc: $rtc)
        }
      `;

      const { data, error } = await supabase.functions.invoke('tradesafe-query', {
        body: { query: mutation, variables: { id: tokenId, value: amount, rtc: useRTC } }
      });

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error withdrawing funds:', error);
      throw error;
    }
  },
};
