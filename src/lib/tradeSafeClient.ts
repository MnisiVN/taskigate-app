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
            settings
            bankAccount {
              name
              accountNumber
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
        mutation UpdateTokenSettings($id: ID!, $settings: TokenSettingsInput!) {
          updateTokenSettings(id: $id, settings: $settings) {
            id
            settings
          }
        }
      `;

      const { data, error } = await supabase.functions.invoke('tradesafe-query', {
        body: { query: mutation, variables: { id: tokenId, settings } }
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
        mutation AddBankAccount($tokenId: ID!, $account: BankAccountInput!) {
          addBankAccount(tokenId: $tokenId, account: $account) {
            id
            bankAccount {
              id
              name
              accountNumber
              accountType
              bankName
              branchCode
            }
          }
        }
      `;

      const { data, error } = await supabase.functions.invoke('tradesafe-query', {
        body: { query: mutation, variables: { tokenId, account } }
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
        query GetTokenStatement($id: ID!, $limit: Int, $page: Int) {
          token(id: $id) {
            statement(limit: $limit, page: $page) {
              id
              type
              amount
              date
              description
              status
              reference
              createdAt
            }
          }
        }
      `;

      const variables: any = { id: tokenId };
      if (limit) variables.limit = typeof limit === 'string' ? parseInt(limit) : limit;
      if (page) variables.page = typeof page === 'string' ? parseInt(page) : page;

      const { data, error } = await supabase.functions.invoke('tradesafe-query', {
        body: { query, variables }
      });

      if (error) throw error;
      return data?.token?.statement || [];
    } catch (error) {
      console.error('Error fetching statement:', error);
      return [];
    }
  },

  withdraw: async (tokenId: string, amount: number, bankAccountId: string | boolean) => {
    try {
      const mutation = `
        mutation WithdrawFunds($tokenId: ID!, $amount: Float!, $bankAccountId: ID, $useRTC: Boolean) {
          withdraw(tokenId: $tokenId, amount: $amount, bankAccountId: $bankAccountId, useRTC: $useRTC) {
            id
            status
            reference
          }
        }
      `;

      const variables: any = { tokenId, amount };
      
      if (typeof bankAccountId === 'boolean') {
        variables.useRTC = bankAccountId;
      } else {
        variables.bankAccountId = bankAccountId;
      }

      const { data, error } = await supabase.functions.invoke('tradesafe-query', {
        body: { query: mutation, variables }
      });

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error withdrawing funds:', error);
      throw error;
    }
  },
};
